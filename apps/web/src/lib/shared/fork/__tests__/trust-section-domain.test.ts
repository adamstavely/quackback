/**
 * Seam T-22: Trust & Security as a portal section with its own domain, through
 * upstream's per-section domains. These run upstream's own routing and link
 * functions with a Trust domain in the map.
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
import { compactSectionLinks, expandSectionLinks, sectionOrigins } from '@/lib/shared/section-links'
import { crossSectionHref, portalHomeHref } from '@/lib/shared/fork/cross-section'

const PRIMARY = 'https://portal.acme.test'
const VERIFIED = '2026-12-01T00:00:00.000Z'
const MAP: SectionDomainMap = { trust: { hostname: 'trust.acme.test', verifiedAt: VERIFIED } }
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

describe('Trust as a portal section', () => {
  it('is a section upstream lists, names and treats as on', () => {
    expect(PORTAL_SECTIONS).toContain('trust')
    expect(usedForLabel('trust')).toBe('Trust & Security')
    expect(
      portalSectionsEnabled({ featureFlags: {}, statusConfig: {}, portalConfig: {} }).trust
    ).toBe(true)
    expect(sectionForPath('/trust')).toBe('trust')
    expect(sectionForPath('/trust/controls')).toBe('trust')
    expect(sectionForPath('/trusted')).toBeNull()
  })

  it('moves /trust from the primary domain to its verified host', () => {
    expect(route('portal.acme.test', '/trust/documents')).toEqual({
      kind: 'redirect',
      status: 301,
      location: 'https://trust.acme.test/trust/documents',
    })
  })

  it('shows the Trust page at / on its host, and sends other sections away', () => {
    expect(route('trust.acme.test', '/')).toEqual({ kind: 'rewrite-home', home: '/trust' })
    expect(route('trust.acme.test', '/trust/updates')).toEqual({ kind: 'pass' })
    expect(route('trust.acme.test', '/roadmap')).toMatchObject({
      kind: 'redirect',
      status: 302,
      location: `${PRIMARY}/roadmap`,
    })
  })

  it('leaves /trust on the primary domain while its host is unverified', () => {
    const pending: SectionDomainMap = { trust: { hostname: 'trust.acme.test', verifiedAt: null } }
    expect(route('portal.acme.test', '/trust', pending)).toEqual({ kind: 'pass' })
  })

  it('links Trust at its own host, and tells the browser so', () => {
    const origins = sectionOrigins({ map: MAP, sectionEnabled: ON, primaryOrigin: PRIMARY })
    expect(origins.trust).toBe('https://trust.acme.test')
    const links = compactSectionLinks({ origins, hostOrigin: PRIMARY, baseUrl: PRIMARY })
    expect(links).toEqual({ hosts: { trust: 'https://trust.acme.test' } })
    expect(expandSectionLinks(PRIMARY, links)?.origins.trust).toBe('https://trust.acme.test')
  })
})

describe('crossSectionHref (fork links)', () => {
  const origins = sectionOrigins({ map: MAP, sectionEnabled: ON, primaryOrigin: PRIMARY })

  it('is a plain link to the Trust host from the primary domain', () => {
    const links = { origins, hostOrigin: PRIMARY }
    expect(crossSectionHref('/trust', links)).toBe('https://trust.acme.test/')
    expect(crossSectionHref('/trust/faq', links)).toBe('https://trust.acme.test/trust/faq')
    expect(crossSectionHref('/support', links)).toBeNull()
  })

  it('goes through the sign-in handoff for a signed-in viewer', () => {
    const href = crossSectionHref('/trust', { origins, hostOrigin: PRIMARY }, { signedIn: true })
    expect(href).not.toBe('https://trust.acme.test/')
    expect(new URL(href!).origin).toBe('https://trust.acme.test')
  })

  it('stays a router link on the Trust host, and links home to the primary domain', () => {
    const links = { origins, hostOrigin: 'https://trust.acme.test' }
    expect(crossSectionHref('/trust/controls', links)).toBeNull()
    expect(crossSectionHref('/changelog', links)).toBe(`${PRIMARY}/changelog`)
  })
})

describe('portalHomeHref (the header logo, seam T-17)', () => {
  const origins = sectionOrigins({ map: MAP, sectionEnabled: ON, primaryOrigin: PRIMARY })

  it('is a router link to the hub on the primary domain', () => {
    expect(portalHomeHref({ origins, hostOrigin: PRIMARY })).toBeNull()
  })

  it('goes back to the hub on the primary domain from the Trust host', () => {
    const links = { origins, hostOrigin: 'https://trust.acme.test' }
    expect(portalHomeHref(links)).toBe(`${PRIMARY}/hub`)
    const signedIn = portalHomeHref(links, { signedIn: true })
    expect(new URL(signedIn!).origin).toBe(PRIMARY)
    expect(signedIn).not.toBe(`${PRIMARY}/hub`)
  })
})
