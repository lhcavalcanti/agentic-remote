import { createStartupPhases, startManagedServer } from './startup-phases.js'

const host = process.env.HOST?.trim() || '127.0.0.1'
const port = Number.parseInt(process.env.PORT || '4318', 10)
const role = process.env.AGENTIC_REMOTE_ROLE?.trim() || 'hub'
const recovery = process.env.AGENTIC_REMOTE_RECOVERY_MODE?.trim() || 'off'

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`)
}
if (role !== 'hub' && role !== 'node') {
  throw new Error(`Invalid AGENTIC_REMOTE_ROLE: ${role}`)
}
if (recovery !== 'off' && recovery !== 'on') {
  throw new Error('AGENTIC_REMOTE_RECOVERY_MODE must be on or off')
}
if (recovery === 'on' && role !== 'hub') {
  throw new Error('AGENTIC_REMOTE_RECOVERY_MODE is only supported on the hub')
}

const phases = createStartupPhases()
async function start(serverRole: 'hub' | 'node') {
  if (recovery === 'on') {
    const { buildRecoveryRoster } = await import('./recovery-roster.js')
    const roster = await phases.run('recovery.roster', () => buildRecoveryRoster(undefined, true))
    await phases.run('fastify.listen', () => roster.listen({ host: '127.0.0.1', port }))
    return roster
  }
  const { buildApp } = await phases.run('app.import', () => import('./app.js'))
  const { app, service } = await phases.run('app.build', () => buildApp({
    logger: true,
    role: serverRole,
    serveStatic: serverRole === 'hub' && process.env.NODE_ENV === 'production',
    cliCanary: true,
    startupPhases: phases,
  }))
  await startManagedServer(app, service, { host, port }, phases)
  return app
}

const app = await start(role)

let shuttingDown = false
async function shutdown(signal: string) {
  if (shuttingDown) {
    return
  }
  shuttingDown = true
  app.log.info({ signal }, 'shutting down')
  await app.close()
}

process.on('SIGINT', () => {
  void shutdown('SIGINT')
})
process.on('SIGTERM', () => {
  void shutdown('SIGTERM')
})
