/**
 * Seam T-22: the About page as a portal section with its own domain
 * (about.acme.com), through upstream's per-section domains, like Trust.
 */
import { describe, expect, it } from 'vitest'
import type { PortalSection } from '@/lib/shared/custom-domains'
import { usedForLabel } from '@/lib/shared/custom-domains'
import {
  PORTAL_SECTIONS,
  portalSectionsEnabled,
  resolveSectionHostRoute,
  sectionForPath,
  type SectionDomainMap,
} from '@/lib/shared/section-domains'
import { sectionOrigins } from '@/lib/shared/section-links'
import { crossSectionHref, portalHomeHref } from '@/lib/shared/fork/cross-section'

const PRIMARY = 'https://portal.acme.test'
const MAP: SectionDomainMap = {
  about: { hostname: 'about.acme.test', verifiedAt: '2026-12-01T00:00:00.000Z' },
}
const ON = Object.fromEntries(PORTAL_SECTIONS.map((s) => [s, true])) as Record<
  PortalSection,
  boolean
>
const route = (host: string, path: string, map: SectionDomainMap = MAP) =>
  resolveSectionHostRoute({
    host,
    path,
    search: '',
    method: 'GET',
    map,
    sectionEnabled: ON,
    primaryOrigin: PRIMARY,
  })

describe('About as a portal section', () => {
  it('is a section upstream lists, names and routes', () => {
    expect(PORTAL_SECTIONS).toContain('about')
    expect(usedForLabel('about')).toBe('About')
    expect(
      portalSectionsEnabled({ featureFlags: {}, statusConfig: {}, portalConfig: {} }).about
    ).toBe(true)
    expect(sectionForPath('/about')).toBe('about')
    expect(sectionForPath('/aboutus')).toBeNull()
  })

  it('moves /about from the primary domain to its verified host', () => {
    expect(route('portal.acme.test', '/about')).toEqual({
      kind: 'redirect',
      status: 301,
      location: 'https://about.acme.test/about',
    })
  })

  it('shows the About page at / on its host, and sends other sections away', () => {
    expect(route('about.acme.test', '/')).toEqual({ kind: 'rewrite-home', home: '/about' })
    expect(route('about.acme.test', '/roadmap')).toMatchObject({
      kind: 'redirect',
      location: `${PRIMARY}/roadmap`,
    })
  })

  it('stays on the primary domain while its host is unverified', () => {
    const pending: SectionDomainMap = { about: { hostname: 'about.acme.test', verifiedAt: null } }
    expect(route('portal.acme.test', '/about', pending)).toEqual({ kind: 'pass' })
  })

  it('links the header tab to the About host, and the logo back to the hub', () => {
    const origins = sectionOrigins({ map: MAP, sectionEnabled: ON, primaryOrigin: PRIMARY })
    expect(origins.about).toBe('https://about.acme.test')
    expect(crossSectionHref('/about', { origins, hostOrigin: PRIMARY })).toBe(
      'https://about.acme.test/'
    )
    expect(portalHomeHref({ origins, hostOrigin: 'https://about.acme.test' })).toBe(
      `${PRIMARY}/hub`
    )
  })
})
