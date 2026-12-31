import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

describe('agentic-remote ask and tell', () => {
  let home: string
  let server: Server
  let respond: (request: IncomingMessage, response: ServerResponse) => void
  const received: { url?: string; body: unknown }[] = []

  beforeEach(async () => {
    home = await mkdtemp(path.join(tmpdir(), 'ask-cli-'))
    received.length = 0
    server = createServer((request, response) => {
      let body = ''
      request.on('data', (chunk) => { body += chunk })
      request.on('end', () => {
        received.push({ url: request.url, body: JSON.parse(body) })
        respond(request, response)
      })
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    await mkdir(path.join(home, '.config', 'agentic-remote'), { recursive: true })
    await writeFile(path.join(home, '.config', 'agentic-remote', 'environment'),
      `HOST=0.0.0.0\nPORT=${(server.address() as AddressInfo).port}\n`)
  })

  afterEach(async () => {
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
    await rm(home, { recursive: true, force: true })
  })

  const json = (status: number, body: unknown) => (_request: IncomingMessage, response: ServerResponse) => {
    response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(body))
  }
  const run = (...args: string[]) => new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
    // Another PORT is set in most sessions; the service's own settings decide.
    execFile(path.resolve('bin/agentic-remote'), args, { env: { PATH: process.env.PATH, HOME: home, PORT: '1' } },
      (error, stdout, stderr) => resolve({ code: error ? Number(error.code) : 0, stdout, stderr }))
  })

  it('prints the answer', async () => {
    respond = json(200, { text: 'Port 4317.\n\nNote: 2 questions left for this mention.' })
    expect(await run('ask', '/uploads/a/mention.md', 'Which "port" does it $USE?')).toEqual({
      code: 0, stdout: 'Port 4317.\n\nNote: 2 questions left for this mention.\n', stderr: '',
    })
    expect(received).toEqual([{
      url: '/agent/references/ask', body: { file: '/uploads/a/mention.md', text: 'Which "port" does it $USE?' },
    }])
  })

  it('leaves a message, with its lines and its quotes', async () => {
    respond = json(200, { text: 'It has your message.' })
    expect(await run('tell', '/uploads/a/mention.md', 'It\'s "done".\n\nUse `$PORT`.')).toMatchObject({ code: 0, stdout: 'It has your message.\n' })
    expect(received).toEqual([{
      url: '/agent/references/tell', body: { file: '/uploads/a/mention.md', text: 'It\'s "done".\n\nUse `$PORT`.' },
    }])
  })

  it.each([
    ['why it was refused', json(429, { error: 'This mention has been used up.' }), 'This mention has been used up.'],
    ['that an older service answered with its page', (_request: IncomingMessage, response: ServerResponse) => {
      response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>')
    }, 'Agentic Remote on this computer is too old for this. Ask the user to update it.'],
    ['that an older node knows no such route', json(404, { message: 'Route POST:/agent/references/ask not found', error: 'Not Found', statusCode: 404 }),
      'Agentic Remote on this computer is too old for this. Ask the user to update it.'],
  ])('says %s', async (_case, answer, message) => {
    respond = answer
    expect(await run('ask', '/uploads/a/mention.md', 'Hello?')).toEqual({ code: 1, stdout: '', stderr: `agentic-remote: ${message}\n` })
  })

  it.each([
    ['tell', 'It is not known whether the message arrived. Do not send it again: ask the user to look there.'],
    ['ask', 'No answer came. Try again later.'],
  ])('does not say the service was not running when it stopped answering: %s', async (use, message) => {
    for (const stop of [
      (request: IncomingMessage) => { request.socket.destroy() },
      // After it took the message, with only part of the answer sent.
      (_request: IncomingMessage, response: ServerResponse) => {
        response.writeHead(200, { 'content-type': 'application/json', 'content-length': 100 })
        response.write('{"text":"It has', () => response.socket?.destroy())
      },
    ]) {
      respond = stop
      expect(await run(use, '/uploads/a/mention.md', 'Hello?')).toEqual({ code: 1, stdout: '', stderr: `agentic-remote: ${message}\n` })
    }
  })

  it('says when the service is not running, and how it is used', async () => {
    await new Promise((resolve) => server.close(resolve))
    expect((await run('ask', '/uploads/a/mention.md', 'Hello?')).stderr)
      .toBe('agentic-remote: Agentic Remote is not running on this computer. Tell the user.\n')
    expect(await run('ask', '/uploads/a/mention.md')).toMatchObject({
      code: 1, stderr: "agentic-remote: usage: agentic-remote ask FILE 'QUESTION'\n",
    })
    expect(await run('tell', '/uploads/a/mention.md')).toMatchObject({
      code: 1, stderr: "agentic-remote: usage: agentic-remote tell FILE 'MESSAGE'\n",
    })
  })
})
