import { provisionPhoneLoginKey } from './phone-login-issuer.js'

try {
  process.stdout.write(`${JSON.stringify(await provisionPhoneLoginKey(), null, 2)}\n`)
} catch {
  process.stderr.write('Cannot provision phone login. Check the Linux service account and systemd user credentials.\n')
  process.exitCode = 1
}
