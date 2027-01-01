import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { isBuiltin } from 'node:module'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'
import { phonePairNodeRepair } from '../server/phone-enrollment-root-entry.js'

const shellQuote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`

// Trusted distribution stat/readlink are the bootstrap tools; Node is not used
// to validate itself. Walk logical and target components without readlink -f.
export function phonePairNodeTrustShell(nodePath = '/usr/bin/node'): string {
  if (!isAbsolute(nodePath) || nodePath.includes('\0')) throw new Error('Absolute Node path required')
  return `phone_node_trusted() {
  p=/; todo=${shellQuote(nodePath.slice(1))}; steps=0; links=0
  while :; do
    steps=$((steps+1)); [ "$steps" -le 256 ] || return 1
    data=$(/usr/bin/stat -c '%u %f %d:%i' -- "$p") || return 1
    set -- $data; [ "$#" -eq 3 ] && [ "$1" = 0 ] || return 1
    mode=$((0x$2)); identity=$3
    if [ $((mode & 61440)) -eq 40960 ]; then
      links=$((links+1)); [ "$links" -le 32 ] || return 1
      target=$(/usr/bin/readlink -n -- "$p" && printf x) || return 1
      target=\${target%x}
      [ -n "$target" ] || return 1
      [ "$data" = "$(/usr/bin/stat -c '%u %f %d:%i' -- "$p")" ] || return 1
      case "$target" in /*) p=/; target=\${target#/};; *) p=\${p%/*}; [ -n "$p" ] || p=/;; esac
      todo="$target\${todo:+/}$todo"
      continue
    fi
    [ $((mode & 3090)) -eq 0 ] || return 1
    if [ -z "$todo" ]; then
      [ $((mode & 61440)) -eq 32768 ] && [ $((mode & 73)) -ne 0 ] && [ -x "$p" ] || return 1
      [ "$identity" = "$(/usr/bin/stat -c '%d:%i' -- "$p")" ] || return 1
      return 0
    fi
    [ $((mode & 61440)) -eq 16384 ] || return 1
    case "$todo" in */*) part=\${todo%%/*}; todo=\${todo#*/};; *) part=$todo; todo=;; esac
    case "$part" in ''|.) ;; ..) p=\${p%/*}; [ -n "$p" ] || p=/;; *) p="\${p%/}/$part";; esac
  done
}
phone_node_trusted || { printf '%s\\n' ${shellQuote(`${phonePairNodeRepair} A copy in a home folder, such as one from nvm, doesn't count.`)} >&2; exit 1; }`
}

function launcher() {
  const quote = shellQuote
  const check = `var v=process.versions.node.split(".").map(Number);if(v[0]<22||(v[0]===22&&v[1]<12)){process.stderr.write(${JSON.stringify(`${phonePairNodeRepair}\n`)});process.exit(1)}`
  const shell = `${phonePairNodeTrustShell()}; /usr/bin/node -e ${quote(check)} || exit 1; ${phonePairNodeTrustShell()}; exec /usr/bin/node "$@"`
  const singleLineShell = shell.split('\n').map(line => {
    const trimmed = line.trim()
    return /(?:\{|;|then|do| in)$/.test(trimmed) ? trimmed : `${trimmed};`
  }).join(' ')
  // A shell/JS polyglot: Node ignores the shell line as a comment; the shell
  // only runs a clean-environment builtin-only version check before exec.
  return `#!/bin/sh\n':' //; exec /usr/bin/env -i PATH=/usr/sbin:/usr/bin:/sbin:/bin SUDO_USER="\${SUDO_USER-}" /bin/sh -c ${quote(singleLineShell)} -- "$0" "$@"\n`
}

type BundleItem = { type: string; imports?: string[]; dynamicImports?: string[]; code?: string; source?: unknown }
export function verifyPhonePairBundle(items: BundleItem[]): string {
  if (items.length !== 1 || items[0].type !== 'chunk') throw new Error('Phone pair build must have exactly one chunk and no assets')
  const chunk = items[0]
  if (chunk.imports?.some(specifier => !isBuiltin(specifier)) || chunk.dynamicImports?.length) {
    throw new Error('Phone pair build has external third-party imports or dynamic chunks')
  }
  const code = chunk.code ?? ''
  for (const match of code.matchAll(/\brequire\s*\(\s*["']([^"']+)["']/g)) {
    if (!isBuiltin(match[1])) throw new Error('Unbundled third-party require in phone pair build')
  }
  if (/\brequire\s*\(\s*[^"'()\s]/.test(code)) throw new Error('Unverifiable dynamic require in phone pair build')
  return code.replace(/\r\n/g, '\n')
}
async function bundled(entry: string, rootBootstrap = false) {
  const result = await build({
    configFile: false, envFile: false, publicDir: false,
    root: resolve(dirname(fileURLToPath(import.meta.url)), '..'),
    logLevel: 'silent', ssr: { noExternal: true },
    define: { __PHONE_PAIR_PACKAGED_ROOT_ENTRY__: String(rootBootstrap) },
    build: {
      ssr: entry, write: false, minify: false, target: 'node22', sourcemap: false,
      rolldownOptions: {
        external: specifier => isBuiltin(specifier),
        output: { format: 'es', inlineDynamicImports: true, entryFileNames: 'bundle.mjs' },
      },
    },
  })
  if (Array.isArray(result) || !('output' in result)) throw new Error('Unexpected phone pair bundler result')
  let code = verifyPhonePairBundle(result.output)
  // Rolldown's CJS interop normally anchors createRequire to import.meta.url.
  // A data URL is not a file. Replace that generated fallback with a builtin-
  // only require: it must never resolve third-party code from the host disk.
  if (code.includes('createRequire(import.meta.url)')) {
    const declaration = 'import { createRequire } from "node:module";'
    if (!code.includes(declaration) || code.split('createRequire(import.meta.url)').length !== 2) {
      throw new Error('Unexpected generated require bootstrap; refuse an unverifiable artifact')
    }
    code = code.replace(declaration, 'import { createRequire, isBuiltin as __phonePairIsBuiltin } from "node:module";')
    code = code.replace('createRequire(import.meta.url)', `((id) => {
      if (!__phonePairIsBuiltin(id)) throw new Error("External dependency loading forbidden");
      return createRequire("file:///agentic-remote-builtin-only.js")(id);
    })`)
  }
  return code
}
export async function buildPhonePairArtifact(outputDirectory = resolve('phone-pair')) {
  if (process.getuid?.() === 0) throw new Error('Build as an unprivileged worker; root must never execute checkout build tooling')
  const output = resolve(outputDirectory)
  const fromWorkspace = relative(process.cwd(), output)
  if (fromWorkspace.startsWith('..') || isAbsolute(fromWorkspace)) throw new Error('Build output must stay inside this workspace')
  const sourceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const command = await bundled(join(sourceRoot, 'server', 'phone-enrollment-command.ts'))
  const entry = await bundled(join(sourceRoot, 'server', 'phone-enrollment-root-entry.ts'), true)
  // Do NOT inline a dynamic command import into the bootstrap: bundlers can
  // eagerly initialize inlined dependencies. The data URL creates a real
  // post-guard module initialization boundary instead.
  const encoded = Buffer.from(command).toString('base64')
  const bytes = Buffer.from(
    launcher() +
    `const phonePairPayload = "${encoded}";\n` + entry,
  )
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  await mkdir(output, { recursive: true, mode: 0o700 })
  const path = join(output, 'agentic-remote-phone-pair')
  await writeFile(path, bytes, { mode: 0o600 })
  await writeFile(`${path}.sha256`, `${sha256}  agentic-remote-phone-pair\n`, { mode: 0o600 })
  return { path, sha256, bytes: bytes.length }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length > 3) throw new Error('Usage: build-phone-pair.ts [workspace-output-directory]')
  buildPhonePairArtifact(process.argv[2]).then(result => {
    process.stdout.write(`${result.sha256}  ${result.path}\n`)
  }).catch(() => { process.stderr.write('Self-contained phone pair build failed; no install performed.\n'); process.exitCode = 1 })
}
