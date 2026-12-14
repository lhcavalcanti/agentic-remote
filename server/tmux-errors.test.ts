import { lstat, readdir, readFile, readlink, realpath, stat } from 'node:fs/promises'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as activeSessions from './active-sessions.js'
import { TmuxTerminalSessionController } from './terminal-session.js'
import { noTmuxServer, tmuxNotInstalled } from './tmux-errors.js'

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))

vi.mock('node:child_process', () => ({
  execFile: Object.assign(vi.fn(), {
    [Symbol.for('nodejs.util.promisify.custom')]: execute,
  }),
}))
vi.mock('node:fs/promises', () => ({
  lstat: vi.fn(),
  readdir: vi.fn(),
  readFile: vi.fn(),
  readlink: vi.fn(),
  realpath: vi.fn(),
  stat: vi.fn(),
}))

const socket = '/owned/tmux-1000/work project'
const header = 'Num       RefCount Protocol Flags    Type St Inode Path\n'
const listener = (name = socket, inode = '42') =>
  `0000000000000000: 00000002 00000000 00010000 0001 01 ${inode} ${name}\n`
const missing = (name = socket) =>
  Object.assign(new Error(`error connecting to ${name} (No such file or directory)`), {
    code: 1,
    stderr: `error connecting to ${name} (No such file or directory)\n`,
  })
const errno = (code: string) => Object.assign(new Error(code), { code })
const files = new Map<string, string>()
const directories = new Map<string, string[]>()
const links = new Map<string, string>()

beforeEach(() => {
  vi.resetAllMocks()
  files.clear()
  directories.clear()
  links.clear()
  links.set('/proc/self/ns/mnt', 'mnt:[1]')
  files.set('/proc/net/unix', header)
  files.set('/proc/self/mountinfo', '1 0 0:1 / /proc rw - proc proc rw\n')
  directories.set('/proc', [])
  vi.mocked(readFile).mockImplementation(async (file) => {
    const contents = files.get(String(file))
    if (contents === undefined) {
      throw errno('ENOENT')
    }
    return contents
  })
  vi.mocked(readdir).mockImplementation(async (directory) => {
    const entries = directories.get(String(directory))
    if (!entries) {
      throw errno('ENOENT')
    }
    return entries as never
  })
  vi.mocked(readlink).mockImplementation(async (file) => {
    const target = links.get(String(file))
    if (!target) {
      throw errno('ENOENT')
    }
    return target
  })
  vi.mocked(realpath).mockImplementation(async (file) => String(file))
  execute.mockImplementation(async (command) => {
    if (command === 'ps') {
      return { stdout: '', stderr: '' }
    }
    throw missing()
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

function server(name = socket, state = 'S'): void {
  directories.set('/proc', ['123'])
  files.set('/proc/123/status', `Name:\ttmux: server\nState:\t${state} (state)\n`)
  files.set('/proc/123/net/unix', header + listener(name))
  directories.set('/proc/123/fd', ['6'])
  links.set('/proc/123/fd/6', 'socket:[42]')
  links.set('/proc/123/ns/mnt', 'mnt:[1]')
}

/** A server in a container's or sandbox's mount namespace, listening at `name` as it sees it. */
function containedServer(name: string): void {
  server(name)
  links.set('/proc/123/ns/mnt', 'mnt:[2]')
}

/**
 * Directories by the path each is reached by -- ours directly, a contained
 * server's through its root -- as [device, inode], a symbolic link, or denied.
 */
function places(entries: Record<string, [device: number, inode: number] | 'link' | 'denied'>): void {
  const lookup = async (file: unknown) => {
    const entry = entries[String(file)]
    if (!entry) {
      throw errno('ENOENT')
    }
    if (entry === 'denied') {
      throw errno('EACCES')
    }
    return entry === 'link'
      ? { isDirectory: () => false, dev: 0n, ino: 0n }
      : { isDirectory: () => true, dev: BigInt(entry[0]), ino: BigInt(entry[1]) }
  }
  vi.mocked(stat).mockImplementation(lookup as never)
  vi.mocked(lstat).mockImplementation(lookup as never)
}

describe('tmux absence evidence', () => {
  it.each([
    missing(),
    { stderr: `no server running on ${socket}\n` },
  ])('does not mistake a live server with a missing socket for absence (%j)', async (failure) => {
    files.set('/proc/net/unix', header + listener())

    expect(await noTmuxServer(failure)).toBe(false)
  })

  it.each([
    missing(),
    { stderr: `no server running on ${socket}\n` },
  ])('accepts a genuinely absent server (%j)', async (failure) => {
    expect(await noTmuxServer(failure)).toBe(true)
  })

  it('uses the failed socket name, not the default socket or ambient TMUX', async () => {
    vi.stubEnv('TMUX', '/unrelated/socket,999,0')
    files.set('/proc/net/unix', header + listener())
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it.each([`${socket} `, `${socket} (another name)`])('preserves unusual socket names (%j)', async (name) => {
    files.set('/proc/net/unix', header + listener(name))
    expect(await noTmuxServer(missing(name))).toBe(false)
    expect(await noTmuxServer({ stderr: `no server running on ${name}\n` })).toBe(false)
  })

  it('allows a cold socket alongside a server proven to use a different socket', async () => {
    const other = '/owned/tmux-1000/other'
    files.set('/proc/net/unix', header + listener(other))
    server(other)
    expect(await noTmuxServer(missing())).toBe(true)
  })

  it('distinguishes a same-namespace relative listener using the server working directory', async () => {
    server('legacy.sock')
    links.set('/proc/123/cwd', '/owned/tmux-1000')
    expect(await noTmuxServer(missing())).toBe(true)

    server('work project')
    expect(await noTmuxServer(missing())).toBe(false)

    server('legacy.sock')
    links.delete('/proc/123/cwd')
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('checks a live server in another network namespace', async () => {
    server()
    expect(await noTmuxServer(missing())).toBe(false)
  })

  describe('beside a server in another mount namespace', () => {
    it('places its socket as that server sees it, not by pathname', async () => {
      // The same pathname is the container's own directory.
      containedServer(socket)
      places({
        '/owned/tmux-1000': [1, 10],
        '/proc/123/root': [2, 1],
        '/proc/123/root/owned': [2, 2],
        '/proc/123/root/owned/tmux-1000': [2, 3],
      })
      expect(await noTmuxServer(missing())).toBe(true)
    })

    it('refuses one listening in our socket directory, shared under another path', async () => {
      containedServer('/shared/work project')
      places({ '/owned/tmux-1000': [1, 10], '/proc/123/root': [2, 1], '/proc/123/root/shared': [1, 10] })
      expect(await noTmuxServer(missing())).toBe(false)
    })

    it('accepts one proven to use another socket in that directory', async () => {
      containedServer('/shared/other')
      places({ '/owned/tmux-1000': [1, 10], '/proc/123/root': [2, 1], '/proc/123/root/shared': [1, 10] })
      expect(await noTmuxServer(missing())).toBe(true)
    })

    it('refuses rather than follow a symbolic link toward its socket', async () => {
      containedServer('/link/work project')
      places({ '/owned/tmux-1000': [1, 10], '/proc/123/root': [2, 1], '/proc/123/root/link': 'link' })
      expect(await noTmuxServer(missing())).toBe(false)
    })

    it('refuses when its socket directory is gone', async () => {
      containedServer('/removed/work project')
      places({ '/owned/tmux-1000': [1, 10], '/proc/123/root': [2, 1] })
      expect(await noTmuxServer(missing())).toBe(false)
    })

    it('refuses when its root cannot be inspected', async () => {
      containedServer('/shared/other')
      places({ '/owned/tmux-1000': [1, 10], '/proc/123/root': 'denied', '/proc/123/root/shared': [2, 2] })
      expect(await noTmuxServer(missing())).toBe(false)
    })

    it('still refuses a relative socket name', async () => {
      containedServer('relative/work project')
      places({ '/owned/tmux-1000': [1, 10], '/proc/123/root': [2, 1], '/proc/123/root/relative': [2, 2] })
      expect(await noTmuxServer(missing())).toBe(false)
    })
  })

  it('rechecks sockets after inspecting processes', async () => {
    let reads = 0
    vi.mocked(readFile).mockImplementation(async (file) => {
      if (file === '/proc/net/unix') {
        reads += 1
        return reads === 1 ? header : header + listener()
      }
      return files.get(String(file)) ?? ''
    })
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('recognizes directory aliases for a live server socket', async () => {
    server('/alias/work project')
    vi.mocked(realpath).mockImplementation(async (file) =>
      String(file).replace('/alias', '/owned/tmux-1000'),
    )
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('refuses a live tmux process without an identifiable listening socket', async () => {
    server()
    files.set('/proc/123/net/unix', header)
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('does not treat a retired zombie server as running', async () => {
    server(socket, 'Z')
    expect(await noTmuxServer(missing())).toBe(true)
  })

  it.each(['EACCES', 'EPERM', 'ENOENT', 'EIO'])('fails closed when socket evidence is unreadable: %s', async (code) => {
    vi.mocked(readFile).mockRejectedValue(errno(code))
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it.each([
    '',
    'not a socket table\n',
    header + 'truncated entry\n',
    (header + listener()).trimEnd(),
  ])('fails closed on incomplete socket evidence (%j)', async (table) => {
    files.set('/proc/net/unix', table)
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('fails closed when process enumeration is denied', async () => {
    vi.mocked(readdir).mockRejectedValue(errno('EACCES'))
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it.each(['hidepid=1', 'hidepid=2', 'hidepid=4', 'hidepid=invisible'])('fails closed on a filtered process table: %s', async (option) => {
    files.set('/proc/self/mountinfo', `1 0 0:1 / /proc rw - proc proc rw,${option}\n`)
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('fails closed when process table visibility is unknown', async () => {
    files.delete('/proc/self/mountinfo')
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('fails closed when process identity cannot be read', async () => {
    server()
    files.set('/proc/123/status', 'unrecognized status')
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('fails closed when a live server descriptor cannot be read', async () => {
    server('/owned/other')
    vi.mocked(readlink).mockImplementation(async (file) => {
      if (String(file).includes('/fd/')) {
        throw errno('EACCES')
      }
      return links.get(String(file)) ?? ''
    })
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('reads past a client connection the server closes during the check', async () => {
    const other = '/owned/tmux-1000/other'
    files.set('/proc/net/unix', header + listener(other))
    server(other)
    // Descriptor 7 was listed, then closed before it could be read.
    directories.set('/proc/123/fd', ['6', '7'])
    expect(await noTmuxServer(missing())).toBe(true)
  })

  it('refuses a server whose listener closes during the check', async () => {
    const other = '/owned/tmux-1000/other'
    files.set('/proc/net/unix', header + listener(other))
    server(other)
    links.delete('/proc/123/fd/6')
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('fails closed when socket aliases cannot be resolved', async () => {
    server('/owned/other')
    vi.mocked(realpath).mockRejectedValue(errno('EACCES'))
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it('fails closed when an unrelated live server lost its socket directory', async () => {
    server('/owned/removed/socket')
    vi.mocked(realpath).mockImplementation(async (file) => {
      if (String(file).startsWith('/owned/removed')) {
        throw errno('ENOENT')
      }
      return String(file)
    })
    expect(await noTmuxServer(missing())).toBe(false)
  })

  it.each([
    null,
    undefined,
    new Error('unclassified failure'),
    { stderr: 'no server running' },
    { stderr: 'no server running on relative/socket' },
    { stderr: `warning\nno server running on ${socket}` },
    { stderr: `error connecting to ${socket} (Permission denied)` },
    { stderr: `error connecting to ${socket} (Connection refused)` },
  ])('does not infer absence from unknown or ambiguous errors (%j)', async (failure) => {
    expect(await noTmuxServer(failure)).toBe(false)
    expect(readFile).not.toHaveBeenCalled()
    expect(readdir).not.toHaveBeenCalled()
  })

  it('keeps executable availability separate from server absence', async () => {
    const failure = errno('ENOENT')
    expect(tmuxNotInstalled(failure)).toBe(true)
    expect(await noTmuxServer(failure)).toBe(false)
    expect(tmuxNotInstalled(missing())).toBe(false)
    expect(tmuxNotInstalled(null)).toBe(false)
    expect(readFile).not.toHaveBeenCalled()
  })
})

describe('tmux absence callers', () => {
  it('retries then rejects discovery of a live server with a missing socket', async () => {
    const failure = missing()
    files.set('/proc/net/unix', header + listener())
    execute.mockImplementation(async (command) => {
      if (command === 'ps') {
        return { stdout: '', stderr: '' }
      }
      throw failure
    })

    await expect(activeSessions.findActiveCopilotProcesses()).rejects.toBe(failure)
    expect(execute.mock.calls.filter(([command]) => command === 'tmux')).toHaveLength(3)
  })

  it('does not report a stopped session when its server socket is lost', async () => {
    files.set('/proc/net/unix', header + listener())
    const kill = vi.spyOn(process, 'kill')

    await expect(activeSessions.stopActiveCopilotSession('owned-session')).rejects.toThrow(
      'No such file or directory',
    )
    expect(kill).not.toHaveBeenCalled()
  })

  it('keeps the original error and retries when the absence probe fails', async () => {
    vi.mocked(readFile).mockRejectedValue(errno('EACCES'))
    await expect(activeSessions.findActiveCopilotProcesses()).rejects.toThrow(
      'No such file or directory',
    )
    expect(execute.mock.calls.filter(([command]) => command === 'tmux')).toHaveLength(3)
  })

  it('can recover through the existing retry loop', async () => {
    files.set('/proc/net/unix', header + listener())
    execute
      .mockResolvedValueOnce({ stdout: '', stderr: '' })
      .mockRejectedValueOnce(missing())
      .mockResolvedValueOnce({ stdout: '', stderr: '' })

    await expect(activeSessions.findActiveCopilotProcesses()).resolves.toEqual([])
    expect(execute.mock.calls.filter(([command]) => command === 'tmux')).toHaveLength(2)
  })

  it('allows discovery on a genuinely cold machine', async () => {
    await expect(activeSessions.findActiveCopilotProcesses()).resolves.toEqual([])
  })

  it('allows discovery on a cold machine beside a container running tmux', async () => {
    containedServer('/tmp/tmux-0/default')
    places({
      '/owned/tmux-1000': [1, 10],
      '/proc/123/root': [2, 1],
      '/proc/123/root/tmp': [2, 2],
      '/proc/123/root/tmp/tmux-0': [2, 3],
    })
    await expect(activeSessions.findActiveCopilotProcesses()).resolves.toEqual([])
  })

  it('keeps a missing executable an availability condition', async () => {
    execute.mockImplementation(async (command) => {
      if (command === 'ps') {
        return { stdout: '', stderr: '' }
      }
      throw errno('ENOENT')
    })
    await expect(activeSessions.findActiveCopilotProcesses()).resolves.toEqual([])
    expect(readFile).not.toHaveBeenCalled()
  })

  it('does not add evidence probes to successful polling', async () => {
    execute.mockResolvedValue({ stdout: '', stderr: '' })
    await expect(activeSessions.findActiveCopilotProcesses()).resolves.toEqual([])
    expect(readFile).not.toHaveBeenCalled()
    expect(readdir).not.toHaveBeenCalledWith('/proc')
  })

  it('refuses terminal creation instead of starting a second server', async () => {
    files.set('/proc/net/unix', header + listener())
    const controller = new TmuxTerminalSessionController()
    await expect(controller.create('owned-session', '/owned', 'test')).rejects.toThrow(
      'No such file or directory',
    )
    expect(execute).toHaveBeenCalledTimes(1)
    expect(execute.mock.calls[0][1][0]).toBe('list-sessions')
  })

  it('starts the first dedicated socket beside an unrelated relative legacy listener', async () => {
    vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed')
    vi.stubEnv('TMUX', 'legacy.sock,123,0')
    server('legacy.sock')
    links.set('/proc/123/cwd', '/owned')
    execute.mockImplementation(async (_command, args: string[]) => {
      if (args[2] === 'new-session') throw new Error('Reached dedicated launch')
      throw missing('/owned/tmux-1000/managed')
    })

    const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
    await expect(controller.create('new-session', '/owned', 'test')).rejects.toThrow('Reached dedicated launch')
    expect(execute.mock.calls.map(([, args]) => args.slice(0, 3))).toEqual([
      ['-L', 'managed', 'list-sessions'],
      ['-L', 'managed', 'new-session'],
    ])
  })

  it('accepts a drained relative socket only when it was explicitly requested', async () => {
    vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed')
    vi.stubEnv('TMUX', 'legacy.sock,123,0')
    vi.mocked(lstat).mockRejectedValue(errno('ENOENT'))
    execute.mockImplementation(async (command, args: string[]) => {
      if (command === 'tmux' && args[0] === '-S') throw missing('legacy.sock')
      return { stdout: '', stderr: '' }
    })
    await expect(activeSessions.findActiveCopilotProcesses()).resolves.toEqual([])
    expect(await noTmuxServer(missing('legacy.sock'))).toBe(false)

    server('legacy.sock')
    const unrelated = header + listener('legacy.sock') +
      listener('legacy.sock', '44').replace('00010000 0001 01', '00000000 0001 03') +
      listener('legacy.sock', '45').replace('00010000 0001 01', '00000000 0002 01')
    files.set('/proc/net/unix', unrelated)
    links.set('/proc/123/cwd', '/unrelated')
    await expect(activeSessions.findActiveCopilotProcesses()).resolves.toEqual([])

    // A listener first appearing in the final snapshot is not the one
    // whose unrelated directory was verified earlier.
    const read = vi.mocked(readFile).getMockImplementation()!
    const newSocket = listener('legacy.sock', '43')
    for (const entry of [newSocket, newSocket.replace('00010000', '00000000')]) {
      let snapshots = 0
      vi.mocked(readFile).mockImplementation(async (file, ...args) => {
        if (file === '/proc/net/unix' && ++snapshots === 2) return unrelated + entry
        return read(file, ...args)
      })
      expect(await noTmuxServer(missing('legacy.sock'), 'legacy.sock')).toBe(false)
    }
    vi.mocked(readFile).mockImplementation(read)

    links.set('/proc/123/cwd', process.cwd())
    await expect(activeSessions.findActiveCopilotProcesses()).rejects.toThrow('legacy.sock')
  })

  it('retries owner discovery on the known launch socket despite a failing legacy socket', async () => {
    vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed')
    vi.stubEnv('TMUX', undefined)
    const scan = vi.spyOn(activeSessions, 'findActiveCopilotProcesses').mockImplementation(async (_partial, sockets) => {
      if (sockets?.[0] !== 'managed') {
        return Object.assign([], { socketFailure: { cause: new Error('Legacy socket unreadable') } })
      }
      return scan.mock.calls.length === 1 ? [] : [{ pid: 456, sessionId: 'new-session', source: 'argument' }]
    })
    execute.mockImplementation(async (_command, args: string[]) => {
      switch (args[2]) {
        case 'list-sessions': return { stdout: 'agentic-remote\t0\t1\n', stderr: '' }
        case 'new-window': return { stdout: 'agentic-remote\t@7\n', stderr: '' }
        case 'display-message': return { stdout: '%7\n', stderr: '' }
        case 'list-panes': return { stdout: '456\t%7\n', stderr: '' }
        case 'capture-pane': throw new Error('Reached the launched pane after retrying')
        default: return { stdout: '', stderr: '' }
      }
    })
    const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
    await expect(controller.create('new-session', '/owned', 'test')).rejects.toThrow('Reached the launched pane after retrying')
    expect(scan.mock.calls.length).toBeGreaterThan(1)
  })

  it('propagates lost socket failures when looking up a known pane owner', async () => {
    vi.spyOn(activeSessions, 'findActiveCopilotProcesses').mockResolvedValue([
      { pid: 456, sessionId: 'owned-session', source: 'argument' },
    ])
    files.set('/proc/net/unix', header + listener())
    const controller = new TmuxTerminalSessionController()

    await expect(controller.has('owned-session')).rejects.toThrow(
      'No such file or directory',
    )
  })
})
