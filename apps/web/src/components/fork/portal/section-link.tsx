import type { ComponentPropsWithoutRef, ReactElement } from 'react'
import { Link } from '@tanstack/react-router'
import { useCrossSectionHref } from './section-href'

type SectionLinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'href'> & {
  to: string
  search?: Record<string, string>
}

/**
 * A link to a portal page that works whichever host the page's section is
 * served at: a router link when it is this host, else a plain link to the
 * section's own host (through the sign-in handoff for a signed-in viewer).
 * The fork's hub and Trust links use it so a section with a custom domain is
 * reached there, not rendered on the wrong host by a client-side navigation.
 */
export function SectionLink({ to, search, ...props }: SectionLinkProps): ReactElement {
  const query = search ? `?${new URLSearchParams(search).toString()}` : ''
  const crossHost = useCrossSectionHref(`${to}${query}`)
  if (crossHost) return <a href={crossHost} {...props} />
  return <Link to={to as never} search={search as never} {...props} />
}
