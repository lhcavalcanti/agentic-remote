type OriginPolicy = {
  origins: Set<string>
  /** An explicit allowlist replaces the default loopback allowance. */
  allowLoopback: boolean
}

const wildcardHosts = new Set(['0.0.0.0', '::', '*'])
const loopbackHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

function isLoopbackHost(host: string): boolean {
  const withoutPort = host.startsWith('[')
    ? host.slice(0, host.indexOf(']') + 1)
    : host.split(':')[0]
  return loopbackHosts.has(withoutPort.toLowerCase())
}

export function originPolicy(): OriginPolicy {
  const configured = (process.env.AGENTIC_REMOTE_ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  if (configured.length > 0) {
    const origins = new Set<string>()
    for (const value of configured) {
      let parsed: URL
      try {
        parsed = new URL(value)
      } catch {
        throw new Error(`Invalid AGENTIC_REMOTE_ALLOWED_ORIGINS entry: ${value}`)
      }
      if (
        (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
        !parsed.host ||
        parsed.origin === 'null'
      ) {
        throw new Error(
          `Invalid AGENTIC_REMOTE_ALLOWED_ORIGINS entry: ${value} (expected http(s)://host[:port])`,
        )
      }
      origins.add(parsed.origin)
    }
    return { origins, allowLoopback: false }
  }
  // Fail closed on the hub address rather than trusting arbitrary Host values.
  const host = process.env.HOST?.trim() || '127.0.0.1'
  const port = process.env.PORT?.trim() || '4318'
  const origins = new Set<string>()
  if (!wildcardHosts.has(host)) {
    const formatted = host.includes(':') && !host.startsWith('[') ? `[${host}]` : host
    try {
      origins.add(new URL(`http://${formatted}:${port}`).origin)
    } catch {
      // An unusable HOST leaves only the loopback allowance below.
    }
  }
  return { origins, allowLoopback: true }
}

export function requestOriginAllowed(
  host: string | undefined,
  origin: string | undefined,
  policy: OriginPolicy,
): boolean {
  if (!host || (!(policy.allowLoopback && isLoopbackHost(host)) &&
    ![...policy.origins].some((allowed) => new URL(allowed).host === host))) {
    return false
  }
  if (!origin) return true
  try {
    const parsed = new URL(origin)
    return (policy.allowLoopback && isLoopbackHost(parsed.host)) || policy.origins.has(parsed.origin)
  } catch {
    return false
  }
}
