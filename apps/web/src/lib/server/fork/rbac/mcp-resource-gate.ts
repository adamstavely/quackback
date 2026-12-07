import type { McpAuthContext } from '@/lib/server/mcp/types'
import { permissionsForLegacyRole } from '@/lib/server/policy/permissions'
import { PERMISSIONS, type PermissionKey } from '@/lib/shared/permissions'

/**
 * Seam R-11: what each MCP resource needs from a team caller's set
 * (plans/v2/10 Appendix A.2). Boards and roadmaps are open to teammates
 * (D-R5); help-center categories keep upstream's team check. An unmapped
 * resource is denied; the coverage test fails when upstream adds one.
 *
 * Portal users are left to upstream: since 0.16 it shows them only what the
 * portal shows and refuses them the team roster (`quackback://members`), which
 * this gate used to do itself.
 */
export const FORK_MCP_RESOURCE_PERMISSIONS: Readonly<
  Record<string, { key: PermissionKey | 'none' }>
> = {
  'quackback://boards': { key: 'none' },
  'quackback://statuses': { key: PERMISSIONS.STATUS_VIEW },
  'quackback://tags': { key: PERMISSIONS.TAG_VIEW },
  'quackback://roadmaps': { key: 'none' },
  'quackback://members': { key: PERMISSIONS.MEMBER_VIEW },
  'quackback://help-center/categories': { key: 'none' },
}

/** An error message for a denied read, or null when the caller may read it. */
export async function forkMcpResourceGate(
  auth: McpAuthContext,
  uri: string
): Promise<string | null> {
  const rule = FORK_MCP_RESOURCE_PERMISSIONS[uri]
  const isTeam = auth.role === 'admin' || auth.role === 'member'
  if (!rule) return isTeam ? `The ${uri} resource is not available to custom roles` : null
  // Portal users are upstream's to judge: since 0.16 it keeps them to what
  // the portal shows and refuses them the team roster itself.
  if (!isTeam) return null
  if (rule.key === 'none') return null
  // A context built without a set (a test fixture) keeps upstream's preset.
  const held = auth.permissions ?? permissionsForLegacyRole(auth.role)
  return held.has(rule.key) ? null : `Requires the '${rule.key}' permission`
}
