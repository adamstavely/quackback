// @vitest-environment happy-dom
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { IntlProvider } from 'react-intl'
import { aboutConfigSchema, type AboutConfigInput } from '@/lib/shared/fork/about/schema'
import type { PortalNavItem } from '@/lib/shared/portal-header-nav'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))
vi.mock('@/components/fork/portal/section-href', () => ({ useCrossSectionHref: () => null }))
vi.mock('@/lib/server/functions/fork/about-portal', () => ({ getAboutNavFn: vi.fn() }))
vi.mock('@/lib/client/hooks/use-root-context', () => ({
  useBaseUrl: () => 'https://portal.acme.test',
  useWorkspaceSettings: () => ({ name: 'Acme', brandingData: { logoUrl: '/logo.png' } }),
}))

const NAV: PortalNavItem[] = [
  {
    kind: 'link',
    id: 'fork-about',
    type: 'link',
    href: 'https://portal.acme.test/about',
    label: 'About',
    newTab: false,
  },
  {
    kind: 'builtin',
    id: 'help',
    type: 'help',
    to: '/hc',
    messageId: 'portal.header.nav.help',
    defaultMessage: 'Help Center',
  },
  {
    kind: 'link',
    id: 'trust',
    type: 'link',
    href: 'https://portal.acme.test/trust',
    label: 'Trust & Security',
    newTab: true,
  },
  {
    kind: 'link',
    id: 'ext',
    type: 'link',
    href: 'https://blog.acme.com',
    label: 'Blog',
    newTab: true,
  },
]
vi.mock('@/components/public/use-portal-nav-items', () => ({ usePortalNavItems: () => NAV }))

const { AboutPageView } = await import('../portal/about-page')

afterEach(cleanup)

const show = (input: AboutConfigInput, images: Record<string, string> = {}) =>
  render(
    <IntlProvider locale="en">
      <AboutPageView content={{ config: aboutConfigSchema.parse(input), images }} />
    </IntlProvider>
  )

describe('the About page (plans/v2/80-about-page.md §4)', () => {
  it('falls back to the workspace name and logo with nothing filled in, and shows only the help links', () => {
    show({})
    expect(screen.getByRole('heading', { level: 1, name: 'Acme' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 2, name: /Key features/ })).toBeNull()
    expect(screen.queryByRole('heading', { level: 2, name: /How it works/ })).toBeNull()
    const help = screen.getByRole('heading', { level: 2, name: 'Find answers, follow along' })
    const list = help.closest('section')!.querySelector('ul')!
    const links = within(list).getAllByRole('link')
    // The portal's own pages, not About itself or an outside site.
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/hc', '/trust'])
    expect(within(list).getByText('How we protect your data')).toBeTruthy()
  })

  it('renders every section an admin filled in, in order', () => {
    show(
      {
        hero: {
          headline: 'Ship faster',
          summary: 'For teams.',
          primary: { label: 'Get started', href: 'https://acme.com/start' },
          secondary: { label: 'Help', href: '' },
          proofPoints: ['SOC 2'],
          imageKey: 'portal-images/hero.png',
          imageAlt: 'The dashboard',
        },
        customers: { show: true, logos: [{ key: 'portal-images/c.png', name: 'Globex' }] },
        features: {
          heading: 'Everything you need',
          flagship: { title: 'Insights' },
          items: [
            { icon: 'bolt', title: 'Fast' },
            { icon: 'lock', title: 'Safe' },
          ],
        },
        steps: { items: [{ title: 'Sign up' }, { title: 'Invite' }] },
        closing: { heading: 'Ready?', primary: { label: 'Start', href: '/hc' } },
      },
      { 'portal-images/hero.png': '/hero.png', 'portal-images/c.png': '/c.png' }
    )
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual([
      'Used by teams at',
      'Everything you need',
      'How it works',
      'Find answers, follow along',
      'Ready?',
    ])
    expect(screen.getByRole('heading', { level: 1, name: 'Ship faster' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Get started' }).getAttribute('href')).toBe(
      'https://acme.com/start'
    )
    // A button with no link is left off.
    expect(screen.queryByRole('link', { name: 'Help' })).toBeNull()
    expect(screen.getByRole('img', { name: 'The dashboard' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Globex' })).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Insights',
      'Fast',
      'Safe',
      'Sign up',
      'Invite',
    ])
    expect(screen.getByRole('link', { name: 'Start' }).getAttribute('href')).toBe('/hc')
  })

  it('hides the customer strip when it is switched off, and the help links when asked', () => {
    show(
      {
        customers: { show: false, logos: [{ key: 'portal-images/c.png', name: 'Globex' }] },
        help: { show: false },
      },
      { 'portal-images/c.png': '/c.png' }
    )
    expect(screen.queryByRole('img', { name: 'Globex' })).toBeNull()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })
})
