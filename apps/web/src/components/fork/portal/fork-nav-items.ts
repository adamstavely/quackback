import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useBaseUrl } from '@/lib/client/hooks/use-root-context'
import { getAboutNavFn } from '@/lib/server/functions/fork/about-portal'
import type { AboutNav } from '@/lib/shared/fork/about/portal'
import type { PortalNavItem } from '@/lib/shared/portal-header-nav'
import { samePortalPath } from './portal-link-tab'

export const ABOUT_PATH = '/about'
export const ABOUT_NAV_ID = 'fork-about'
export const ABOUT_NAV_QUERY_KEY = ['fork', 'about', 'nav'] as const

/**
 * Seam T-25 (plans/v2/80-about-page.md §6): the fork's tabs in the portal
 * header. While the About page is on, its tab comes first, before upstream's
 * tabs and whatever order an admin gave them. It is a link item pointing at
 * this portal, so the header renders it through seam T-19 as an in-app tab,
 * or as a link to the page's own domain when it has one. A link an admin added
 * by hand to the same page is dropped, so the tab never shows twice.
 */
export function withForkNavItems(
  items: PortalNavItem[],
  about: AboutNav | undefined,
  baseUrl: string | undefined
): PortalNavItem[] {
  if (!about || !baseUrl) return items
  const href = `${baseUrl.replace(/\/$/, '')}${ABOUT_PATH}`
  const rest = items.filter(
    (item) => item.kind !== 'link' || samePortalPath(item.href, baseUrl) !== ABOUT_PATH
  )
  return [
    { kind: 'link', id: ABOUT_NAV_ID, type: 'link', href, label: about.label, newTab: false },
    ...rest,
  ]
}

/**
 * The About tab's data. While the page renders on the server the read starts
 * into the query cache and streams down with the page, so the tab is there on
 * first paint and costs the browser no extra request.
 */
export function useForkNavItems(items: PortalNavItem[]): PortalNavItem[] {
  const queryClient = useQueryClient()
  // Only react-query's two basic hooks, which every portal test's mock of it
  // provides; the key matches `aboutKeys.nav()`, so admin writes refresh it.
  const options = {
    queryKey: ABOUT_NAV_QUERY_KEY,
    queryFn: (): Promise<AboutNav> => getAboutNavFn(),
    staleTime: 60_000,
  }
  if (typeof window === 'undefined') void queryClient.prefetchQuery?.(options)
  const { data } = useQuery(options)
  const baseUrl = useBaseUrl()
  return withForkNavItems(items, data, baseUrl)
}
