import { createInterface } from 'node:readline/promises'
import { setTimeout as delay } from 'node:timers/promises'
import QRCode from 'qrcode'
import { PhoneEnrollmentError, PhoneEnrollmentPartialSuccessError, PhoneEnrollmentTerminalError, PhoneEnrollmentStore, requirePhoneEnrollmentRoot } from './phone-enrollment-store.js'
import { phonePairPolicySavedMessage, requireRootPhonePairApproval, resolveRootPhonePairHub, type RootPhonePairApproval } from './phone-enrollment-root-entry.js'
import { phoneDeviceMetadataFields } from './phone-login-policy.js'

export const phoneEnrollmentHelp = `Pair phones from a local root terminal on the WSL hub.
Usage: agentic-remote-phone-pair [enroll|allow-renewal|list|remove <number|name|full-ID>] [options]
  --hub-uid <uid>          Optional explicit non-root hub service UID override
  --hub-gid <gid>          Optional explicit non-root hub group override
  --config <absolute>      Original config (default /etc/agentic-remote/phone.json)
  --devices <absolute>     Phone permissions (default /etc/agentic-remote/phone-devices.json)
  --run-directory <path>  Pairing files (default /run/agentic-remote/phone-enrollment)
  --help                  Show this help
enroll: scan local QR, Microsoft sign-in, compare and confirm on this computer.
Renewal without a browser is a separate yes/no choice; defaults to no.
allow-renewal: confirm renewal for the original configured phone, with no new QR.
list: display phone numbers, names, pairing dates and silent renewal settings.
remove: stop a phone signing in; access already granted can last about a day.
The original phone keeps its older two-step sign-in. To stop that too, remove
AGENTIC_REMOTE_PHONE_LOGIN_CONFIG from the hub service configuration and restart
the hub. This disables sign-in for every phone.
The updated hub discovers the default permissions file without a restart. Other
paths require AGENTIC_REMOTE_PHONE_DEVICES_CONFIG. All parent directories must
be root-trusted, without symlinks.
Invitation files are root:hub-group 0640; their directories are 0750.
An existing file lock requires the local root owner to check it before retrying.
No credentials are decrypted, copied, or sent to a QR rendering service.
Run only the reviewed root-installed self-contained tool, never checkout TS/tsx.
Explicit UID/GID overrides require a separate root yes/no confirmation.
`

export type PhoneEnrollmentIO = {
  isTTY: boolean
  write: (text: string) => void
  ask: (prompt: string) => Promise<string>
  renderQr?: (privateQr: string) => Promise<void>
  size?: () => { columns: number; rows: number }
}
const displayName = (name: string) => name.replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu,
  character => `\\u{${character.codePointAt(0)!.toString(16)}}`)

export function renderPhoneEnrollmentQr(privateQr: string): Promise<string> {
  return QRCode.toString(privateQr.startsWith('ARPHONE:') ? [{ data: privateQr, mode: 'alphanumeric' }] : privateQr,
    { type: 'utf8', margin: 4, errorCorrectionLevel: privateQr.startsWith('ARPHONE:') ? 'L' : 'M' })
}

export async function displayPhoneEnrollmentQr(io: PhoneEnrollmentIO, qr: string, signal: AbortSignal) {
  const rendered = await renderPhoneEnrollmentQr(qr)
  const lines = ['On your iPhone, tap Connect > Scan pairing code', ...rendered.split('\n')]
  const columns = Math.max(...lines.map(line => [...line].length)), rows = lines.length
  let warned = false
  for (;;) {
    if (signal.aborted) throw signal.reason
    const size = io.size?.() ?? { columns: process.stdout.columns ?? 0, rows: process.stdout.rows ?? 0 }
    if (size.columns >= columns && size.rows >= rows) break
    if (!warned) { io.write(`Resize to at least ${columns} columns and ${rows} rows. Waiting; no QR printed.\n`); warned = true }
    await delay(250, undefined, { signal })
  }
  io.write('\x1b[2J\x1b[H' + lines.map((line, index) => index ? `\x1b[47;30m${line}\x1b[0m` : line).join('\n'))
}

type PhoneEnrollmentCommand = 'enroll' | 'allow-renewal' | 'list' | 'remove'
function options(args: string[]) {
  let command: PhoneEnrollmentCommand = 'enroll'
  const remaining = [...args]
  if (['enroll', 'allow-renewal', 'list', 'remove'].includes(remaining[0] ?? '')) command = remaining.shift() as PhoneEnrollmentCommand
  const deviceId = command === 'remove' ? remaining.shift() : undefined
  if (command === 'remove' && (!deviceId || deviceId.length > 64 || deviceId.startsWith('--') ||
    /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(deviceId))) {
    throw new PhoneEnrollmentError('Choose a phone number, unique name or full ID from agentic-remote-phone-pair list')
  }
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
  return { command, deviceId, hubUid, hubGid, operatorConfigPath, paths }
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
    size: () => ({ columns: process.stdout.columns ?? 0, rows: process.stdout.rows ?? 0 }),
  }
  let expiry: ReturnType<typeof setTimeout> | undefined
  try {
    if ((selected.hubUid !== undefined || selected.hubGid !== undefined) &&
      !await yesNo(io, 'Do you confirm these explicit root hub UID/GID overrides?')) {
      io.write('Nothing was changed.\n')
      return
    }
    const suggestedUser = process.env.SUDO_USER ?? ''
    const suggestion = /^[a-z_][a-z0-9_-]{0,63}$/i.test(suggestedUser) ? suggestedUser : 'hub'
    const { hubUid, hubGid } = await resolveRootPhonePairHub({
      ...selected, isTTY: io.isTTY,
      askServiceAccount: async () => (await io.ask(`Which Linux user runs the hub? [${suggestion}]: `)).trim() || suggestion,
    })
    if (selected.command === 'list') {
      for (const device of await store.list()) io.write(`${device.number}. ${displayName(device.name)} | ${device.pairedAt ?? 'date unavailable'} | Silent renewal ${device.renewal ? 'on' : 'off'} | ${device.id}${device.original ? ' | Older two-step sign-in remains' : ''}\n`)
      return
    }
    if (selected.command === 'remove') {
      const device = await store.findDevice(selected.deviceId!)
      const olderSignIn = 'It still has older two-step sign-in. To stop that too, remove AGENTIC_REMOTE_PHONE_LOGIN_CONFIG from the hub service configuration and restart the hub; this disables sign-in for all phones.'
      const effect = device.original ? `This stops silent renewal. ${olderSignIn}` : "It can't sign in here any more."
      if (!await yesNo(io, `Remove ${displayName(device.name)}? ${effect} Access it already has can last up to about a day.`)) {
        io.write('Nothing was changed.\n')
        return
      }
      const result = await store.remove(device.id, hubGid)
      io.write(`Removed ${displayName(device.name)}. ${result.legacyRemains ? olderSignIn : 'Access it already has can last up to about a day.'}\n`)
      return
    }
    if (selected.command === 'allow-renewal') {
      if (!await yesNo(io, 'Let this phone renew its sign-in by itself, without opening a browser?')) {
        io.write('Nothing was changed.\n')
        return
      }
      await store.allowOriginalRenewal(hubGid)
      io.write("Silent renewal is on. If this phone hasn't signed in since the hub update, it may need one browser sign-in first.\n")
      return
    }
    const invitation = await store.createInvitation(hubUid, hubGid)
    expiry = setTimeout(() => controller.abort(new Error('Invitation expired')), Math.max(0, invitation.metadata.expires - Date.now()))
    try {
      if (io.renderQr) await io.renderQr(invitation.qrText())
      else await displayPhoneEnrollmentQr(io, invitation.qrText(), controller.signal)
      let candidate = await store.readProposal(invitation.metadata.id)
      while (!candidate) {
        await delay(250, undefined, { signal: controller.signal })
        candidate = await store.readProposal(invitation.metadata.id)
      }
      await store.confirm(invitation, candidate, async comparison => {
        io.write('\x1b[2J\x1b[H')
        const confirmed = await yesNo(io, `Your phone should show ${comparison}. Does it match?`)
        let name: string | undefined
        if (confirmed) {
          for (;;) {
            const value = (await io.ask('Name for this phone [iPhone]: ')).trim() || 'iPhone'
            const checked = phoneDeviceMetadataFields.name.safeParse(value)
            if (checked.success && checked.data && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(checked.data)) { name = checked.data; break }
            io.write('Use a name of 1–64 printable characters. Enter another name.\n')
          }
        }
        const renewal = confirmed && await yesNo(io, 'Let this phone renew its sign-in by itself, without opening a browser?')
        return { confirmed, renewal, name }
      })
      io.write('Paired. Your phone opens Sessions in a few seconds.\n')
    } catch (error) {
      if (!(error instanceof PhoneEnrollmentPartialSuccessError) && !(error instanceof PhoneEnrollmentTerminalError) &&
        (controller.signal.aborted || Date.now() >= invitation.metadata.expires)) {
        await store.expire(invitation)
        throw new PhoneEnrollmentTerminalError('expired')
      }
      throw error
    } finally { invitation.cancel() }
  } catch (error) {
    if (error instanceof PhoneEnrollmentPartialSuccessError) io.write(`${phonePairPolicySavedMessage}\n`)
    if (error instanceof PhoneEnrollmentTerminalError) {
      io.write(error.status === 'declined' ? 'Nothing was changed.\n' : 'Pairing code expired. Nothing was changed. Run agentic-remote-phone-pair again.\n')
      if (error.status === 'declined') return
    }
    throw error
  } finally {
    clearTimeout(expiry)
    terminal?.close()
  }
}
