import { useSectionLinks, useSessionContext } from '@/lib/client/hooks/use-root-context'
import { PORTAL_HOME_PATH } from '@/lib/shared/fork/portal-home'
import { crossSectionHref } from '@/lib/shared/fork/cross-section'

export function useCrossSectionHref(path: string): string | null {
  const links = useSectionLinks()
  const signedIn = useSessionContext()?.user != null
  return crossSectionHref(path, links, { signedIn })
}

/**
 * Where the logo goes (seam T-17): the help hub on the primary domain; on a
 * section's own host, `/`, that section's home, as upstream's logo does.
 */
export function usePortalHomePath(): string {
  const links = useSectionLinks()
  return links && links.hostOrigin !== links.origins.primary ? '/' : PORTAL_HOME_PATH
}
