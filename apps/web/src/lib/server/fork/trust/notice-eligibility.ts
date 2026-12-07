import type { PrincipalId, SegmentId } from '@quackback/ids'
import { and, db, eq, invitation, principal, user } from '@/lib/server/db'
import { isForkFeatureEnabled } from '@/lib/server/fork/settings/features'

/**
 * Whether a subscriber may still be told about a Trust & Security update (fork
 * code review follow-up, 2026-12-06). A subscription outlives the reasons it
 * was allowed: someone can be blocked, leave, or lose access to a private
 * portal after subscribing, and the page itself can be turned off. Each notice
 * re-checks at send time, using upstream's own portal-access rules
 * (`evaluatePortalAccess`), the same rule upstream 0.16 applies to its emails.
 *
 * Without a request there is no session, so the widget sign-in grant (which
 * depends on how a session was created) cannot apply: someone admitted only
 * that way is skipped. Lookups fail closed.
 */
export type NoticeEligibility = { ok: true } | { ok: false; reason: string }

export async function trustNoticeEligibility(principalId: PrincipalId): Promise<NoticeEligibility> {
  if (!(await isForkFeatureEnabled('trust'))) return { ok: false, reason: 'trust page is off' }

  const [who] = await db
    .select({
      type: principal.type,
      role: principal.role,
      blockedAt: principal.blockedAt,
      email: user.email,
      emailVerified: user.emailVerified,
    })
    .from(principal)
    .leftJoin(user, eq(user.id, principal.userId))
    .where(eq(principal.id, principalId))
    .limit(1)
  if (!who || who.type !== 'user') return { ok: false, reason: 'no longer a person' }
  if (who.blockedAt) return { ok: false, reason: 'blocked' }

  const { getPortalConfig } = await import('@/lib/server/domains/settings/settings.service')
  const portal = await getPortalConfig()
  if (portal.access?.visibility !== 'private') return { ok: true }

  const email = who.email?.toLowerCase() ?? null
  const verified = !!who.emailVerified && !!email
  const [invite] =
    verified && email
      ? await db
          .select({ id: invitation.id })
          .from(invitation)
          .where(
            and(
              eq(invitation.email, email),
              eq(invitation.kind, 'portal'),
              eq(invitation.status, 'accepted')
            )
          )
          .limit(1)
      : []
  const allowedSegmentIds = portal.access?.allowedSegmentIds ?? []
  let inSegment = false
  if (verified && allowedSegmentIds.length > 0) {
    const { segmentIdsForPrincipal } =
      await import('@/lib/server/domains/segments/segment-membership.service')
    const mine = await segmentIdsForPrincipal(principalId)
    inSegment = allowedSegmentIds.some((id) => mine.has(id as SegmentId))
  }

  const { evaluatePortalAccess } = await import('@/lib/server/domains/settings/portal-access')
  const result = evaluatePortalAccess({
    visibility: 'private',
    role: who.role as Parameters<typeof evaluatePortalAccess>[0]['role'],
    isAuthenticated: true,
    userEmail: email,
    emailVerified: verified,
    allowedDomains: portal.access?.allowedDomains ?? [],
    hasAcceptedPortalInvite: !!invite,
    widgetSignInEnabled: false,
    hasViaWidgetMarker: false,
    identifyVerificationEnabled: true,
    isInAllowedSegment: inSegment,
  })
  return result.granted ? { ok: true } : { ok: false, reason: 'no portal access' }
}
