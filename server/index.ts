import { buildApp } from './app.js'
import { defaultPhoneDevicesConfig, loadPhoneLoginIssuer } from './phone-login-issuer.js'
import { PhoneEnrollmentStore } from './phone-enrollment-store.js'
import type { PhoneEnrollmentBroker } from './phone-enrollment-routes.js'
import { createStartupPhases, startManagedServer } from './startup-phases.js'

const host = process.env.HOST?.trim() || '127.0.0.1'
const port = Number.parseInt(process.env.PORT || '4318', 10)
const role = process.env.AGENTIC_REMOTE_ROLE?.trim() || 'hub'

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`)
}
if (role !== 'hub' && role !== 'node') {
  throw new Error(`Invalid AGENTIC_REMOTE_ROLE: ${role}`)
}

const phases = createStartupPhases()
const phoneLogin = role === 'hub' ? await loadPhoneLoginIssuer() : undefined
let phoneEnrollment: PhoneEnrollmentBroker | undefined
if (phoneLogin?.v2) {
  const configPath = process.env.AGENTIC_REMOTE_PHONE_LOGIN_CONFIG?.trim()
  const devicesPath = process.env.AGENTIC_REMOTE_PHONE_DEVICES_CONFIG?.trim() || defaultPhoneDevicesConfig
  if (!configPath) throw new Error('Phone enrollment requires the trusted issuer')
  const store = new PhoneEnrollmentStore({
    configPath, devicesPath,
    directory: process.env.AGENTIC_REMOTE_PHONE_PAIRING_DIRECTORY?.trim() || '/run/agentic-remote/phone-enrollment',
  })
  phoneEnrollment = {
    readInvite: id => store.readInvite(id),
    propose: proposal => store.propose(proposal),
    status: (id, device, options) => store.status(id, device, options),
  }
}
const { app, service } = await phases.run('app.build', () => buildApp({
  phoneLogin,
  phoneEnrollment,
  logger: true,
  role,
  serveStatic: role === 'hub' && process.env.NODE_ENV === 'production',
  cliCanary: true,
  startupPhases: phases,
}))

await startManagedServer(app, service, { host, port }, phases)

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
