import { checkPhoneCredentials, preflightPhoneLogin, provisionPhoneLoginKey } from './phone-login-issuer.js'

async function main() {
  const [option, ...extra] = process.argv.slice(2)
  if (extra.length || (option !== undefined && option !== '--check-systemd' && option !== '--check')) {
    throw new Error('Usage: phone-login-setup.ts [--check-systemd | --check]')
  }
  try {
    await checkPhoneCredentials()
  } catch {
    throw new Error('Phone login needs non-root Linux and working systemd 256+ user-scoped host encryption. No tunnel was queried.')
  }
  if (option === '--check-systemd') {
    console.log('User-scoped systemd credential round trip passed.')
  } else if (option === '--check') {
    try {
      await preflightPhoneLogin()
    } catch {
      throw new Error('Check the operator file, origins, Linux CLI digest, owner login, tunnel, single port and private ACLs.')
    }
    console.log('Owner, tunnel, single port and ACL checks passed. No grant requested.')
  } else {
    const keys = await provisionPhoneLoginKey()
    process.stdout.write(`${JSON.stringify(keys, null, 2)}\n`)
  }
}

main().catch((error: Error) => {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
})
