/**
 * Sends a query-less `GET /` to the help hub, the portal home (D-T15), on the
 * primary domain only: a section's own host keeps its own home.
 *
 * Registered last in `start.ts` (seam T-16), after workspace resolution, so an
 * unknown or deleted workspace host still gets its own 404 rather than a
 * redirect. The redirect is temporary (307), so a browser never caches it.
 * Why this lives at the request layer rather than on the route is explained in
 * `lib/shared/fork/portal-home.ts`.
 */
import { createMiddleware } from '@tanstack/react-start'
import { isBarePortalRootRequest, PORTAL_HOME_PATH } from '@/lib/shared/fork/portal-home'

export const portalHomeMiddleware = createMiddleware().server(
  async ({ next, request, context }) => {
    const redirect = await hubRedirect(request, context, isSectionHost)
    return redirect ?? next()
  }
)

/**
 * The redirect to the hub for this request, or null to leave it alone. On a
 * section's own host (help.acme.com, trust.acme.com) `/` is that section's
 * home, which upstream's section routing has already settled: it marks the
 * request with the home, except for the feedback board, whose home is `/`
 * itself. Neither is the hub's to take.
 */
export async function hubRedirect(
  request: Request,
  context: unknown,
  onSectionHost: (host: string | null) => Promise<boolean>
): Promise<Response | null> {
  if (!isBarePortalRootRequest(request.method, request.url, request.headers.get('referer')))
    return null
  if ((context as { sectionHome?: string } | undefined)?.sectionHome) return null
  if (await onSectionHost(request.headers.get('host'))) return null
  return new Response(null, { status: 307, headers: { Location: PORTAL_HOME_PATH } })
}

/** Whether `host` is a section's own routed host rather than the primary domain. */
async function isSectionHost(host: string | null): Promise<boolean> {
  const { sectionHostOrigin } = await import('@/lib/server/domains/settings/section-links')
  return (await sectionHostOrigin(host).catch(() => null)) !== null
}
