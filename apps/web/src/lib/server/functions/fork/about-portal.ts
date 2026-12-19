import { createServerFn } from '@tanstack/react-start'
import type { AboutNav, AboutPage } from '@/lib/shared/fork/about/portal'

/**
 * The portal's About page (plans/v2/80-about-page.md §4). A marketing page, so
 * it shows to everyone the portal admits, signed in or not. Off until an admin
 * turns it on; the flag check comes first and is cached, so a workspace
 * without the page pays nothing.
 */
export const getAboutPageFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AboutPage> => {
    const { isForkFeatureEnabled } = await import('@/lib/server/fork/settings/features')
    if (!(await isForkFeatureEnabled('about'))) return { status: 'off' }
    // A private portal's gate covers this page as it does every other.
    const { resolvePortalAccessForRequest } = await import('@/lib/server/functions/portal-access')
    const access = await resolvePortalAccessForRequest()
    if (!access.granted) return { status: 'off' }
    const { buildAboutPageContent } = await import('@/lib/server/fork/about/about.service')
    return { status: 'ok', content: await buildAboutPageContent() }
  }
)

/** The About tab in the portal header (seam T-25): null while the page is off. */
export const getAboutNavFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AboutNav> => {
    const { getAboutNav } = await import('@/lib/server/fork/about/about.service')
    return getAboutNav()
  }
)
