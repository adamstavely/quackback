import { describe, expect, it } from 'vitest'
import { buildRailItems } from '@/components/admin/admin-sidebar'
import { FORK_RAIL_ITEMS, withForkRailItems } from '@/components/fork/admin-rail'
import { DEFAULT_FEATURE_FLAGS, type FeatureFlags } from '@/lib/shared/types'
import { ALL_PERMISSIONS, PERMISSIONS } from '@/lib/shared/permissions'

/** Every product on, so every rail item is present. */
const ALL_ON = Object.fromEntries(
  Object.keys(DEFAULT_FEATURE_FLAGS).map((key) => [key, true])
) as unknown as FeatureFlags

describe('admin rail with fork items (seam F-4)', () => {
  // As the sidebar renders it: upstream's items plus the fork's (seam F-4).
  const items = withForkRailItems(
    buildRailItems(ALL_ON, ALL_PERMISSIONS),
    FORK_RAIL_ITEMS,
    ALL_PERMISSIONS
  )

  it('gives every item its own icon', () => {
    const icons = items.map((item) => item.icon)
    expect(new Set(icons).size).toBe(icons.length)
  })

  it('puts Announcements right after Status', () => {
    const hrefs = items.map((item) => item.href)
    expect(hrefs.indexOf('/admin/announcements')).toBe(hrefs.indexOf('/admin/status') + 1)
  })

  it('puts Trust & Security right after Announcements', () => {
    const hrefs = items.map((item) => item.href)
    expect(hrefs.indexOf('/admin/trust')).toBe(hrefs.indexOf('/admin/announcements') + 1)
  })

  // Since 0.16 upstream hides rail items the viewer cannot open; fork items follow.
  it('hides a fork item from someone without its view permission', () => {
    const keys = ALL_PERMISSIONS.filter((k) => k !== PERMISSIONS.TRUST_VIEW)
    const hrefs = withForkRailItems(buildRailItems(ALL_ON, keys), FORK_RAIL_ITEMS, keys).map(
      (item) => item.href
    )
    expect(hrefs).toContain('/admin/announcements')
    expect(hrefs).not.toContain('/admin/trust')
  })
})
