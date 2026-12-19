import { FlagIcon, InformationCircleIcon, ShieldCheckIcon } from '@heroicons/react/24/solid'
import { PERMISSIONS } from '@/lib/shared/permissions'
import { forkDescriptor } from '@/lib/shared/fork/copy'

/**
 * Fork areas in the admin rail (seam F-4 in `components/admin/admin-sidebar.tsx`).
 * Each item sits after the item named by `after` (upstream's, or an earlier fork item), or before Analytics
 * when that item is hidden. Fork labels are English (D-N1, D-U3): descriptors
 * built by `forkDescriptor`, outside the catalogues. Like upstream's
 * items since 0.16, an item shows only to someone holding its `permission`.
 */
export const FORK_RAIL_ITEMS = [
  {
    label: forkDescriptor('fork.admin.nav.announcements', 'Announcements'),
    href: '/admin/announcements',
    icon: FlagIcon,
    permission: PERMISSIONS.ANNOUNCEMENT_VIEW,
    after: '/admin/status',
  },
  {
    label: forkDescriptor('fork.admin.nav.trust', 'Trust & Security'),
    href: '/admin/trust',
    icon: ShieldCheckIcon,
    permission: PERMISSIONS.TRUST_VIEW,
    after: '/admin/announcements',
  },
  {
    label: forkDescriptor('fork.admin.nav.about', 'About page'),
    href: '/admin/about',
    icon: InformationCircleIcon,
    permission: PERMISSIONS.SETTINGS_BRANDING,
    after: '/admin/trust',
  },
]

export function withForkRailItems<T extends { href: string }>(
  items: T[],
  extra: ReadonlyArray<T & { after: string; permission: string }>,
  permissions: ReadonlySet<string> | readonly string[]
): T[] {
  const holds = (key: string) =>
    Array.isArray(permissions)
      ? permissions.includes(key)
      : (permissions as ReadonlySet<string>).has(key)
  const result = [...items]
  for (const { after, permission, ...item } of extra) {
    if (!holds(permission)) continue
    const anchor = result.findIndex((i) => i.href === after)
    const fallback = result.findIndex((i) => i.href === '/admin/analytics')
    const at = anchor >= 0 ? anchor + 1 : fallback >= 0 ? fallback : result.length
    result.splice(at, 0, item as unknown as T)
  }
  return result
}
