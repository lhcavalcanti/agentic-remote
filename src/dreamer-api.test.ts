import { afterEach, describe, expect, it, vi } from 'vitest'
import { HUB_ERROR_RESPONSE_HEADER } from '../shared/hub-read-failure'
import { getDreamer, saveDreamerSettings } from './dreamer-api'
import { HubSignInExpiredError, hubSignInExpired, setHubSignInExpired } from './hub-sign-in'

afterEach(() => {
  vi.unstubAllGlobals()
  setHubSignInExpired(false)
})

const snapshot = { available: true, revision: 1, settings: { enabled: false, timeZone: 'UTC' } }

describe('Dreamer API', () => {
  it('reads with no-store and submits versioned settings to the hub', async () => {
    const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify(snapshot)))
    vi.stubGlobal('fetch', fetch)
    expect(await getDreamer()).toEqual(snapshot)
    expect(fetch).toHaveBeenLastCalledWith('/api/manager/dreamer', expect.objectContaining({ cache: 'no-store' }))
    await saveDreamerSettings({ revision: 1, enabled: true, timeZone: 'UTC' })
    expect(fetch).toHaveBeenLastCalledWith('/api/manager/dreamer/settings', expect.objectContaining({
      method: 'PUT', body: JSON.stringify({ revision: 1, enabled: true, timeZone: 'UTC' }),
    }))
  })

  it('preserves conflict status without leaking raw server exception text', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private failure text', { status: 409 })))
    await expect(getDreamer()).rejects.toMatchObject({ status: 409 })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private failure text', { status: 500 })))
    await expect(getDreamer()).rejects.toThrow('Dreamer is unavailable. Try refreshing later.')
  })

  it('distinguishes a gateway 503 on a read from an unavailable Dreamer and a write', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('upstream unavailable', { status: 503 })))
    await expect(getDreamer()).rejects.toMatchObject({ status: 503, hubReadUnavailable: true })
    const write = await saveDreamerSettings({ revision: 1, enabled: true, timeZone: 'UTC' })
      .catch((error: unknown) => error)
    expect(write).not.toHaveProperty('hubReadUnavailable')

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Service Unavailable' }, { status: 503 })))
    await expect(getDreamer()).rejects.toMatchObject({ status: 503, hubReadUnavailable: true })

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Dreamer is unavailable on this hub.' }, { status: 503 })))
    const failure = await getDreamer().catch((error: unknown) => error)
    expect(failure).toMatchObject({ status: 503 })
    expect(failure).not.toHaveProperty('hubReadUnavailable')
  })

  it.each([
    'Dreamer is unavailable because Oracle is not running on this hub.',
    'Dreamer storage is unavailable on this hub.',
    'Dreamer is unavailable on this hub.',
  ])('recognizes the hub’s 503 refusal: %s', async (message) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(
      { error: 'Service Unavailable', message },
      { status: 503, headers: { [HUB_ERROR_RESPONSE_HEADER]: '1' } },
    )))
    const failure = await getDreamer().catch((error: unknown) => error)
    expect(failure).toMatchObject({ status: 503 })
    expect(failure).not.toHaveProperty('hubReadUnavailable')
  })

  it('reports a sign-in gateway challenge as an expired sign-in, not an unavailable Dreamer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, {
      status: 401,
      headers: { 'www-authenticate': 'Cloudflare-Access resource_metadata="https://hub.example/"' },
    })))
    await expect(getDreamer()).rejects.toBeInstanceOf(HubSignInExpiredError)
    expect(hubSignInExpired()).toBe(true)
  })

  it('rejects unsupported hub responses rather than displaying a fake empty plan', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')))
    await expect(getDreamer()).rejects.toThrow('This hub returned an unreadable Dreamer response.')
  })
})
