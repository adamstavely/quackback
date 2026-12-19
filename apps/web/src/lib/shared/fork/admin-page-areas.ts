/**
 * The fork's admin pages, for upstream's admin-route-areas check (0.17, seam
 * T-24): each page seeds a message area or renders from the shell. The fork's
 * pages are English and seed none, so they are the shell's.
 */
export const FORK_ADMIN_PAGE_AREAS = {
  'announcements.tsx': 'shell',
  'trust.tsx': 'shell',
  'about.tsx': 'shell',
} as const
