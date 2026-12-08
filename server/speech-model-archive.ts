import { spawn } from 'node:child_process'
import { minimalWorkerEnvironment } from './worker-environment.js'

/**
 * The extractor voice-install runs (`voice_extract_archive` in
 * bin/agentic-remote), word for word; a test keeps the two identical. It
 * streams the archive, refuses anything but regular files and directories,
 * absolute or escaping paths, sparse or duplicate entries, and stops once the
 * entry count or expanded bytes pass what was pinned.
 */
export const VOICE_ARCHIVE_EXTRACTOR = String.raw`import os
from pathlib import Path, PurePosixPath
import sys
import tarfile

(
    archive_path,
    archive_type,
    destination_text,
    expected_bytes_text,
    expected_entries_text,
) = sys.argv[1:]
destination = Path(destination_text)
expected_bytes = int(expected_bytes_text)
expected_entries = int(expected_entries_text)
archive_modes = {
    "tar.gz": "r|gz",
    "tar.bz2": "r|bz2",
}

def fail(message):
    raise SystemExit(f"agentic-remote: {message}")

def normalized_member(member):
    if "\0" in member.name or "\\" in member.name:
        fail(f"unsafe archive path: {member.name}")
    relative = PurePosixPath(member.name)
    if relative.is_absolute() or ".." in relative.parts:
        fail(f"unsafe archive path: {member.name}")
    normalized = str(relative)
    if normalized in ("", "."):
        if not member.isdir():
            fail(f"unsafe archive path: {member.name}")
        return relative, normalized
    return relative, normalized

try:
    mode = archive_modes.get(archive_type)
    if mode is None:
        fail(f"unsupported archive type: {archive_type}")
    destination.mkdir(parents=True, exist_ok=True)
    root = destination.resolve()
    entries = 0
    expanded = 0
    declared = set()
    path_types = {}
    with tarfile.open(archive_path, mode) as archive:
        for member in archive:
            entries += 1
            if entries > expected_entries:
                fail(f"archive entry count exceeds pinned {expected_entries}")
            if not (member.isfile() or member.isdir()):
                fail("voice archives may contain only regular files and directories")
            if member.sparse is not None or any(
                key.startswith("GNU.sparse") for key in member.pax_headers
            ):
                fail("voice archives must not contain sparse files")
            expanded += member.size
            if expanded > expected_bytes:
                fail(f"archive expanded bytes exceed pinned {expected_bytes}")

            relative, normalized = normalized_member(member)
            if normalized in declared:
                fail(f"duplicate archive path: {member.name}")
            declared.add(normalized)
            if normalized in ("", "."):
                continue

            parts = relative.parts
            for index in range(1, len(parts)):
                ancestor = str(PurePosixPath(*parts[:index]))
                if path_types.get(ancestor) == "file":
                    fail(f"archive path type conflict: {member.name}")
                path_types.setdefault(ancestor, "directory")
            member_type = "directory" if member.isdir() else "file"
            previous_type = path_types.get(normalized)
            if previous_type is not None and previous_type != member_type:
                fail(f"archive path type conflict: {member.name}")
            path_types[normalized] = member_type

            target = destination.joinpath(*relative.parts)
            parent = target.parent
            parent.mkdir(parents=True, exist_ok=True)
            resolved_parent = parent.resolve()
            if os.path.commonpath((root, resolved_parent)) != str(root):
                fail(f"unsafe archive path: {member.name}")
            if member.isdir():
                target.mkdir(mode=0o755, exist_ok=True)
                if not target.is_dir() or target.is_symlink():
                    fail(f"archive directory is not safe: {member.name}")
                continue

            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
            if hasattr(os, "O_NOFOLLOW"):
                flags |= os.O_NOFOLLOW
            try:
                descriptor = os.open(target, flags, 0o644)
            except OSError as error:
                fail(f"could not create archive file {member.name}: {error}")
            source = archive.extractfile(member)
            if source is None:
                os.close(descriptor)
                fail(f"could not read archive file: {member.name}")
            copied = 0
            try:
                with os.fdopen(descriptor, "wb") as output:
                    while True:
                        chunk = source.read(min(1024 * 1024, member.size - copied + 1))
                        if not chunk:
                            break
                        copied += len(chunk)
                        if copied > member.size:
                            fail(f"archive file exceeded declared size: {member.name}")
                        output.write(chunk)
            finally:
                source.close()
            if copied != member.size:
                fail(
                    f"archive file size mismatch for {member.name}: "
                    f"expected {member.size}, got {copied}"
                )

        if entries != expected_entries:
            fail(
                f"archive entry count mismatch: expected {expected_entries}, "
                f"got {entries}"
            )
        if expanded != expected_bytes:
            fail(
                f"archive expanded byte mismatch: expected {expected_bytes}, "
                f"got {expanded}"
            )
except (tarfile.TarError, OSError) as error:
    fail(
        f"could not validate or extract {archive_type} voice archive "
        f"(compression must match the manifest): {error}"
    )
`

/**
 * Runs before the extractor and ends Python with the server that started it,
 * so an unpacking a crash cut short cannot write into a directory the next
 * start has already cleaned up: at once on Linux, where the kernel kills it
 * when the server exits, and within a fifth of a second elsewhere or if the
 * server was already gone.
 */
const EXIT_WITH_SERVER = String.raw`import os, threading, time

_server = int(os.environ["AGENTIC_REMOTE_EXTRACTOR_PARENT"])
try:
    import ctypes, signal
    ctypes.CDLL(None).prctl(1, signal.SIGKILL)  # PR_SET_PDEATHSIG
except Exception:
    pass

def _exit_with_server():
    while os.getppid() == _server:
        time.sleep(0.2)
    os._exit(1)

threading.Thread(target=_exit_with_server, daemon=True).start()
`

export interface VoiceArchiveExtraction {
  archive: string
  type: 'tar.bz2' | 'tar.gz'
  destination: string
  expectedBytes: number
  expectedEntries: number
  signal?: AbortSignal
}

const MAX_ERROR_OUTPUT = 16_384

/** Unpacks a pinned archive with python3, failing with the extractor's own reason. */
export function extractVoiceArchive(input: VoiceArchiveExtraction): Promise<void> {
  const { signal } = input
  if (signal?.aborted) return Promise.reject(abortError())
  return new Promise<void>((resolve, reject) => {
    const child = spawn('python3', [
      '-',
      input.archive,
      input.type,
      input.destination,
      String(input.expectedBytes),
      String(input.expectedEntries),
    ], {
      env: { ...minimalWorkerEnvironment(process.env), AGENTIC_REMOTE_EXTRACTOR_PARENT: String(process.pid) },
      stdio: ['pipe', 'ignore', 'pipe'],
    })
    let errors = ''
    let aborted = false
    const onAbort = () => {
      aborted = true
      child.kill('SIGKILL')
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', (chunk: string) => {
      if (errors.length < MAX_ERROR_OUTPUT) errors += chunk
    })
    child.stdin.on('error', () => undefined)
    child.once('error', (error) => {
      signal?.removeEventListener('abort', onAbort)
      reject(new Error(`could not run python3 to unpack the model: ${error.message}`))
    })
    child.once('close', (code) => {
      signal?.removeEventListener('abort', onAbort)
      if (aborted) reject(abortError())
      else if (code === 0) resolve()
      else reject(new Error(extractorReason(errors) ?? `unpacking failed with exit code ${code}`))
    })
    child.stdin.end(`${EXIT_WITH_SERVER}\n${VOICE_ARCHIVE_EXTRACTOR}`)
  })
}

function extractorReason(output: string): string | undefined {
  const lines = output.split('\n').map((line) => line.trim()).filter(Boolean)
  const reason = lines.reverse().find((line) => line.startsWith('agentic-remote: '))
  return reason?.slice('agentic-remote: '.length)
}

function abortError(): Error {
  const error = new Error('unpacking was cancelled')
  error.name = 'AbortError'
  return error
}
