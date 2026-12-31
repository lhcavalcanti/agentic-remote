import { createInterface } from 'node:readline/promises'
import { setTimeout as delay } from 'node:timers/promises'
import QRCode from 'qrcode'
import { PhoneEnrollmentError, PhoneEnrollmentStore, requirePhoneEnrollmentRoot } from './phone-enrollment-store.js'
import { requireRootPhonePairApproval, resolveRootPhonePairHub, type RootPhonePairApproval } from './phone-enrollment-root-entry.js'

export const phoneEnrollmentHelp = `Local Linux root phone enrollment (WSL hub; no tunnel management).
Usage: agentic-remote-phone-pair [enroll|allow-renewal] [options]
  --operator-config <path> Owner profile (default /etc/agentic-remote/phone-pair-operator.json)
  --hub-uid <uid>          Optional explicit non-root hub service UID override
  --hub-gid <gid>          Optional explicit non-root hub group override
  --config <absolute>      Original config (default /etc/agentic-remote/phone.json)
  --devices <absolute>     Sidecar (default /etc/agentic-remote/phone-devices.json)
  --run-directory <path>  Public invites/proposals (default /run/agentic-remote/phone-enrollment)
  --help                  Show this help
enroll: scan local QR, Microsoft sign-in, compare and confirm on this computer.
Renewal without a browser is a separate yes/no choice; defaults to no.
allow-renewal: confirm renewal for the original configured phone, with no new QR.
The runtime must read the same paths; set AGENTIC_REMOTE_PHONE_DEVICES_CONFIG to
the sidecar. All parent directories must be root-trusted, without symlinks.
Invitation files are root:hub-group 0640; their directories are 0750.
Existing policy locks require explicit local owner recovery; never auto-recover.
No credentials are decrypted, copied, or sent to a QR rendering service.
Run only the reviewed root-installed self-contained tool, never checkout TS/tsx.
Hub UID is trusted-admin equivalent for the existing issuer CLI credentials.
Explicit enrollment UID/GID overrides require a separate root yes/no confirmation.
`

export type PhoneEnrollmentIO = {
  isTTY: boolean
  write: (text: string) => void
  ask: (prompt: string) => Promise<string>
  renderQr?: (privateQr: string) => Promise<void>
}

export function renderPhoneEnrollmentQr(privateQr: string): Promise<string> {
  return QRCode.toString(privateQr, { type: 'terminal', small: true, errorCorrectionLevel: 'M' })
}

function options(args: string[]) {
  let command: 'enroll' | 'allow-renewal' = 'enroll'
  const remaining = [...args]
  if (remaining[0] === 'enroll' || remaining[0] === 'allow-renewal') command = remaining.shift() as 'enroll' | 'allow-renewal'
  const paths = {
    configPath: '/etc/agentic-remote/phone.json',
    devicesPath: '/etc/agentic-remote/phone-devices.json',
    directory: '/run/agentic-remote/phone-enrollment',
  }
  let hubUid: number | undefined, hubGid: number | undefined
  let operatorConfigPath = '/etc/agentic-remote/phone-pair-operator.json'
  const seen = new Set<string>()
  while (remaining.length) {
    const flag = remaining.shift()!
    if (seen.has(flag)) throw new PhoneEnrollmentError('Duplicate option')
    seen.add(flag)
    if (!['--hub-uid', '--hub-gid', '--operator-config', '--config', '--devices', '--run-directory'].includes(flag)) throw new PhoneEnrollmentError('Unknown option')
    const value = remaining.shift()
    if (!value || value.startsWith('--')) throw new PhoneEnrollmentError('Missing option value')
    if (flag === '--hub-uid' || flag === '--hub-gid') {
      if (!/^[1-9][0-9]{0,9}$/.test(value) || Number(value) > 2147483647) throw new PhoneEnrollmentError(`Invalid ${flag}`)
      if (flag === '--hub-uid') hubUid = Number(value)
      else hubGid = Number(value)
    } else if (flag === '--config') paths.configPath = value
    else if (flag === '--devices') paths.devicesPath = value
    else if (flag === '--operator-config') operatorConfigPath = value
    else paths.directory = value
  }
  return { command, hubUid, hubGid, operatorConfigPath, paths }
}

async function yesNo(io: PhoneEnrollmentIO, prompt: string) {
  for (;;) {
    const answer = (await io.ask(`${prompt} [yes/no; default no]: `)).trim().toLowerCase()
    if (answer === 'yes') return true
    if (answer === 'no' || answer === '') return false
    io.write('Please answer yes or no.\n')
  }
}

// Only the local root terminal receives the secret-bearing QR. Public runtime
// methods persist proposals and report policy status; neither can issue grants.
export async function runPhoneEnrollmentCommand(args: string[], suppliedIO?: PhoneEnrollmentIO, approval?: RootPhonePairApproval): Promise<void> {
  requirePhoneEnrollmentRoot()
  await requireRootPhonePairApproval(approval, import.meta.url)
  if (args.length === 1 && args[0] === '--help') {
    if (suppliedIO) suppliedIO.write(phoneEnrollmentHelp)
    else process.stdout.write(phoneEnrollmentHelp)
    return
  }
  const selected = options(args)
  if (!(suppliedIO?.isTTY ?? (process.stdin.isTTY && process.stdout.isTTY))) {
    throw new PhoneEnrollmentError('A trusted interactive local terminal is required')
  }
  const store = new PhoneEnrollmentStore(selected.paths)
  const controller = new AbortController()
  const terminal = suppliedIO ? undefined : createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  terminal?.on('SIGINT', () => controller.abort(new Error('Operator interrupted')))
  terminal?.on('close', () => controller.abort(new Error('Operator terminal closed')))
  const io: PhoneEnrollmentIO = suppliedIO ?? {
    isTTY: true,
    write: text => { process.stdout.write(text) },
    ask: prompt => terminal!.question(prompt, { signal: controller.signal }),
  }
  let expiry: ReturnType<typeof setTimeout> | undefined
  try {
    if (selected.command === 'allow-renewal') {
      if (!await yesNo(io, 'May the original configured phone renew without a browser?')) throw new PhoneEnrollmentError('Operator declined renewal permission')
      await store.allowOriginalRenewal()
      io.write('Original phone renewal permission saved; original phone.json unchanged.\n')
      return
    }
    if ((selected.hubUid !== undefined || selected.hubGid !== undefined) &&
      !await yesNo(io, 'Do you confirm these explicit root operator hub UID/GID overrides?')) {
      throw new PhoneEnrollmentError('Operator declined explicit hub identity overrides')
    }
    const { hubUid, hubGid } = await resolveRootPhonePairHub(selected)
    const invitation = await store.createInvitation(hubUid, hubGid)
    expiry = setTimeout(() => controller.abort(new Error('Invitation expired')), Math.max(0, invitation.metadata.expires - Date.now()))
    try {
      io.write('Scan this private QR on your phone, then sign in with Microsoft. Nothing is granted before this computer confirms.\n')
      if (io.renderQr) await io.renderQr(invitation.qrText())
      else io.write(await renderPhoneEnrollmentQr(invitation.qrText()))
      let candidate = await store.readProposal(invitation.metadata.id)
      while (!candidate) {
        await delay(250, undefined, { signal: controller.signal })
        candidate = await store.readProposal(invitation.metadata.id)
      }
      await store.confirm(invitation, candidate, async comparison => {
        io.write(`Verified phone comparison: ${comparison}\n`)
        const confirmed = await yesNo(io, 'Does the phone show this comparison, and do you confirm pairing?')
        const renewal = confirmed && await yesNo(io, 'May this phone renew without a browser?')
        return { confirmed, renewal }
      })
      io.write('Phone paired. Return to Sessions; ordinary Connect will use this phone key without another scan.\n')
    } finally { invitation.cancel() }
  } finally {
    clearTimeout(expiry)
    terminal?.close()
  }
}
