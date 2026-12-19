import { describe, expect, it, vi } from 'vitest'
import type { PortalNavItem } from '@/lib/shared/portal-header-nav'

vi.mock('@/lib/server/functions/fork/about-portal', () => ({ getAboutNavFn: vi.fn() }))

const { withForkNavItems, ABOUT_NAV_ID } = await import('../fork-nav-items')

const BASE = 'https://portal.acme.test'
const builtin = (type: 'feedback' | 'roadmap'): PortalNavItem => ({
  kind: 'builtin',
  id: type,
  type,
  to: type === 'feedback' ? '/' : '/roadmap',
  messageId: `portal.header.nav.${type}`,
  defaultMessage: type,
})
const link = (id: string, href: string): PortalNavItem => ({
  kind: 'link',
  id,
  type: 'link',
  href,
  label: id,
  newTab: true,
})

describe('the About tab in the portal header (seam T-25)', () => {
  const items = [builtin('feedback'), builtin('roadmap'), link('trust', `${BASE}/trust`)]

  it('is not there while the page is off', () => {
    expect(withForkNavItems(items, null, BASE)).toBe(items)
    expect(withForkNavItems(items, undefined, BASE)).toBe(items)
  })

  it('comes first while the page is on, with the admin’s label, as an in-portal link', () => {
    const result = withForkNavItems(items, { label: 'Our story' }, BASE)
    expect(result.map((item) => item.id)).toEqual([ABOUT_NAV_ID, 'feedback', 'roadmap', 'trust'])
    expect(result[0]).toEqual({
      kind: 'link',
      id: ABOUT_NAV_ID,
      type: 'link',
      href: `${BASE}/about`,
      label: 'Our story',
      newTab: false,
    })
  })

  it('replaces a link an admin added to the same page, so it shows once', () => {
    const withManual = [
      link('manual', `${BASE}/about`),
      ...items,
      link('ext', 'https://acme.com/about'),
    ]
    const ids = withForkNavItems(withManual, { label: 'About' }, `${BASE}/`).map((item) => item.id)
    expect(ids).toEqual([ABOUT_NAV_ID, 'feedback', 'roadmap', 'trust', 'ext'])
  })
})
