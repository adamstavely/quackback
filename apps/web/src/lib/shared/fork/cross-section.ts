import { crossHostHref } from '@/lib/shared/section-handoff'
import { sectionUrl, type SectionOrigins } from '@/lib/shared/section-links'
import { sectionForPath } from '@/lib/shared/section-domains'
import { PORTAL_HOME_PATH } from './portal-home'

type Links = { origins: SectionOrigins; hostOrigin: string } | null | undefined

/**
 * The plain link a portal path needs when its section is served on another
 * host than this page's (trust.acme.com for `/trust`, or the primary domain
 * from a section host), else null for a router link. A client-side navigation
 * never reaches the server's section routing, so crossing hosts must be a
 * full link; a signed-in viewer goes through upstream's sign-in handoff so
 * they arrive signed in. Upstream's header does this for its built-in tabs
 * (`crossHostTabHref`); this is the same for any path the fork links to.
 */
export function crossSectionHref(
  path: string,
  links: Links,
  { signedIn = false }: { signedIn?: boolean } = {}
): string | null {
  const section = sectionForPath(path.replace(/[?#].*$/, '') || '/')
  if (!section || !links || links.origins[section] === links.hostOrigin) return null
  return crossHostHref(sectionUrl(section, path, links.origins), { links, signedIn })
}

/**
 * Where the logo goes from a section's own host (seam T-17): the help hub,
 * which is the portal's home and lives on the primary domain, as a plain link
 * through the sign-in handoff. Null on the primary domain, where the logo is a
 * router link to the hub.
 */
export function portalHomeHref(
  links: Links,
  { signedIn = false }: { signedIn?: boolean } = {}
): string | null {
  if (!links || links.hostOrigin === links.origins.primary) return null
  return crossHostHref(`${links.origins.primary}${PORTAL_HOME_PATH}`, { links, signedIn })
}
