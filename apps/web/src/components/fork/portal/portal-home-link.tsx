import type { ComponentPropsWithoutRef, ReactElement } from 'react'
import { Link } from '@tanstack/react-router'
import { useSectionLinks, useSessionContext } from '@/lib/client/hooks/use-root-context'
import { portalHomeHref } from '@/lib/shared/fork/cross-section'
import { PORTAL_HOME_PATH } from '@/lib/shared/fork/portal-home'

/**
 * The header logo's link (seam T-17): always the help hub, the portal's home.
 * On the primary domain it is a router link; on a section's own host
 * (trust.acme.com) it is a plain link back to the hub on the primary domain,
 * through the sign-in handoff so a signed-in viewer stays signed in.
 */
export function PortalHomeLink(props: Omit<ComponentPropsWithoutRef<'a'>, 'href'>): ReactElement {
  const links = useSectionLinks()
  const signedIn = useSessionContext()?.user != null
  const crossHost = portalHomeHref(links, { signedIn })
  if (crossHost) return <a href={crossHost} {...props} />
  return <Link to={PORTAL_HOME_PATH} {...props} />
}
