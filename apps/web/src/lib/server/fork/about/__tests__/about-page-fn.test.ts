import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ enabled: true, granted: true }))

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({
    handler: (fn: () => unknown) => fn,
    validator: () => ({ handler: (fn: () => unknown) => fn }),
  }),
}))
vi.mock('@/lib/server/fork/settings/features', () => ({
  isForkFeatureEnabled: async () => state.enabled,
}))
vi.mock('@/lib/server/functions/portal-access', () => ({
  resolvePortalAccessForRequest: async () => ({ granted: state.granted }),
}))
vi.mock('@/lib/server/fork/about/about.service', () => ({
  buildAboutPageContent: async () => ({ config: { navLabel: 'About' }, images: {} }),
}))

const { getAboutPageFn } = await import('@/lib/server/functions/fork/about-portal')
const call = getAboutPageFn as unknown as () => Promise<{ status: string }>

beforeEach(() => {
  state.enabled = true
  state.granted = true
})

describe('the portal About page (plans/v2/80-about-page.md §4)', () => {
  it('is off until the workspace turns it on', async () => {
    state.enabled = false
    expect(await call()).toEqual({ status: 'off' })
  })

  it('shows to anyone the portal admits, signed in or not', async () => {
    expect(await call()).toEqual({
      status: 'ok',
      content: { config: { navLabel: 'About' }, images: {} },
    })
  })

  it('stays behind a private portal’s gate', async () => {
    state.granted = false
    expect(await call()).toEqual({ status: 'off' })
  })
})
