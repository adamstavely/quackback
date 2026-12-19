import type { PortalSection } from '@/lib/shared/custom-domains'
import { forkDescriptor } from './copy'

/**
 * The fork's portal sections (seam T-22): parts of the portal that are not one
 * of upstream's built-in nav tabs but can still have a custom domain of their
 * own (trust.acme.com for Trust & Security), through upstream's per-section
 * domains (v0.16). Each table here is spread into upstream's matching table in
 * `custom-domains.ts`, `section-domains.ts`, `section-links.ts`,
 * `domains-permissions.ts` and the Custom domains dialog, so routing, sign-in
 * across hosts, links, the admin card and the daily domain checks all treat
 * Trust and About like any section. Client-safe and pure, like those modules.
 */
export type ForkPortalSection = 'trust' | 'about'

export const FORK_PORTAL_SECTIONS = [
  'trust',
  'about',
] as const satisfies readonly ForkPortalSection[]

/** The page `/` shows on the section's own host. */
export const FORK_SECTION_HOME: Record<ForkPortalSection, string> = {
  trust: '/trust',
  about: '/about',
}

/** The paths that belong to each section, as upstream's `SECTION_PREFIXES`. */
export const FORK_SECTION_PREFIXES: ReadonlyArray<[string, PortalSection]> = [
  ['/trust', 'trust'],
  ['/about', 'about'],
]

/** How the admin pages name each section. */
export const FORK_SECTION_LABELS: Record<ForkPortalSection, string> = {
  trust: 'Trust & Security',
  about: 'About',
}

/** The same names as message descriptors, for the admin's translated domain pages (0.17). */
export const FORK_SECTION_LABEL_MESSAGES = {
  trust: forkDescriptor('fork.domains.usedFor.trust', 'Trust & Security'),
  about: forkDescriptor('fork.domains.usedFor.about', 'About'),
}

/** The name the Custom domains dialog suggests in front of a domain. */
export const FORK_SECTION_DOMAIN_PREFIX: Record<ForkPortalSection, string> = {
  trust: 'trust',
  about: 'about',
}

/**
 * Whether each fork section is on, for upstream's synchronous section checks.
 * The fork's switches live in `fork_settings`, which those pure checks cannot
 * read, so a Trust or About domain is always routed; while the page is off,
 * its path answers not found on every host, as it does without a domain.
 */
export const FORK_SECTIONS_ENABLED: Record<ForkPortalSection, boolean> = {
  trust: true,
  about: true,
}

/** Every fork section off, for upstream's "no section has a host" table. */
export const FORK_SECTIONS_OFF: Record<ForkPortalSection, boolean> = {
  trust: false,
  about: false,
}

/** Every fork section, by name, for upstream's completeness check. */
export const FORK_SECTION_NAMES: Record<ForkPortalSection, true> = { trust: true, about: true }
