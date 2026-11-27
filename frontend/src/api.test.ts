// @vitest-environment jsdom

import { afterEach, expect, it, vi } from 'vitest'
import { api } from './api'

afterEach(() => vi.unstubAllGlobals())

it('uses a safe diagnostic code instead of an untrusted daemon message', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: { code: 'PROFILE_DAEMON_UNAVAILABLE', message: 'setup_key=secret' } }) }))
  await expect(api('/api/profiles')).rejects.toThrow('PROFILE_DAEMON_UNAVAILABLE')
})
