import { crossHostHref } from '@/lib/shared/section-handoff'
import { sectionUrl, type SectionOrigins } from '@/lib/shared/section-links'
import { sectionForPath } from '@/lib/shared/section-domains'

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
