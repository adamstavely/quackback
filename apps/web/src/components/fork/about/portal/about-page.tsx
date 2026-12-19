import type { ComponentType, ReactElement, ReactNode, SVGProps } from 'react'
import { useId } from 'react'
import { useIntl } from 'react-intl'
import {
  ArrowRightIcon,
  BoltIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  CheckIcon,
  ClockIcon,
  Cog6ToothIcon,
  GlobeAltIcon,
  LockClosedIcon,
  PuzzlePieceIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from '@heroicons/react/24/outline'
import { Button } from '@/components/ui/button'
import { SectionLink } from '@/components/fork/portal/section-link'
import { samePortalPath } from '@/components/fork/portal/portal-link-tab'
import { ABOUT_NAV_ID } from '@/components/fork/portal/fork-nav-items'
import { usePortalNavItems } from '@/components/public/use-portal-nav-items'
import { useBaseUrl, useWorkspaceSettings } from '@/lib/client/hooks/use-root-context'
import { forkMessage } from '@/lib/shared/fork/copy'
import type { AboutButton, AboutIcon } from '@/lib/shared/fork/about/schema'
import {
  aboutImageUrl,
  isCompleteButton,
  type AboutPageContent,
} from '@/lib/shared/fork/about/portal'
import { cn } from '@/lib/shared/utils'

/**
 * The portal's About page (plans/v2/80-about-page.md §4): a marketing page
 * about the product this portal supports. Every word comes from the admin
 * page; a section with nothing in it is left off. Built from the platform's
 * own primitives and theme tokens, so it takes the workspace's colours, fonts
 * and light or dark theme like every other portal page.
 */

const ICONS: Record<AboutIcon, ComponentType<SVGProps<SVGSVGElement>>> = {
  bolt: BoltIcon,
  chart: ChartBarIcon,
  users: UsersIcon,
  shield: ShieldCheckIcon,
  puzzle: PuzzlePieceIcon,
  sparkles: SparklesIcon,
  clock: ClockIcon,
  globe: GlobeAltIcon,
  chat: ChatBubbleLeftRightIcon,
  lock: LockClosedIcon,
  cog: Cog6ToothIcon,
  rocket: RocketLaunchIcon,
}

/** A button an admin set up: a portal path goes through the section-aware link. */
function AboutLink({
  button,
  className,
  children,
}: {
  button: AboutButton
  className?: string
  children: ReactNode
}): ReactElement {
  if (button.href.startsWith('/')) {
    return (
      <SectionLink to={button.href} className={className}>
        {children}
      </SectionLink>
    )
  }
  return (
    <a href={button.href} rel="noopener noreferrer" className={className}>
      {children}
    </a>
  )
}

function Eyebrow({ children }: { children: ReactNode }): ReactElement {
  return (
    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary" />
      {children}
    </p>
  )
}

function FeatureIcon({ icon }: { icon: AboutIcon }): ReactElement {
  const Icon = ICONS[icon]
  return (
    <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
      <Icon aria-hidden className="h-5 w-5" />
    </span>
  )
}

/** The places "Find answers" lists: the portal's own tabs this viewer can open. */
const SECTION_BLURBS: Record<string, [string, string]> = {
  feedback: ['fork.about.help.feedback', 'Share an idea or vote on what matters to you'],
  roadmap: ['fork.about.help.roadmap', 'What the team is working on next'],
  changelog: ['fork.about.help.changelog', 'What shipped recently, and what changed'],
  help: ['fork.about.help.help', 'Guides and answers to common questions'],
  support: ['fork.about.help.support', 'Ask the team a question'],
  status: ['fork.about.help.status', 'Live service health and incident history'],
  '/trust': ['fork.about.help.trust', 'How we protect your data'],
}

interface HelpLink {
  id: string
  to: string
  label: string
  blurb: string | null
}

function useHelpLinks(): HelpLink[] {
  const intl = useIntl()
  const baseUrl = useBaseUrl()
  const blurb = (key: string) => {
    const entry = SECTION_BLURBS[key]
    return entry ? forkMessage(intl, entry[0], entry[1]) : null
  }
  return usePortalNavItems().flatMap((item): HelpLink[] => {
    if (item.id === ABOUT_NAV_ID) return []
    if (item.kind === 'builtin') {
      const label =
        item.label ??
        intl.formatMessage({ id: item.messageId, defaultMessage: item.defaultMessage })
      return [{ id: item.id, to: item.to, label, blurb: blurb(item.type) }]
    }
    const path = samePortalPath(item.href, baseUrl)
    return path ? [{ id: item.id, to: path, label: item.label, blurb: blurb(path) }] : []
  })
}

export function AboutPageView({ content }: { content: AboutPageContent }): ReactElement {
  const intl = useIntl()
  const ids = useId()
  const settings = useWorkspaceSettings()
  const helpLinks = useHelpLinks()
  const { config, images } = content
  const { hero, customers, features, steps, help, closing } = config
  const workspaceName = settings?.name ?? ''
  const logoUrl = aboutImageUrl(images, hero.logoKey) ?? settings?.brandingData?.logoUrl ?? null
  const heroImage = aboutImageUrl(images, hero.imageKey)
  const flagshipImage = aboutImageUrl(images, features.flagship.imageKey)
  const customerLogos = customers.logos
    .map((logo) => ({ ...logo, url: aboutImageUrl(images, logo.key) }))
    .filter((logo): logo is typeof logo & { url: string } => !!logo.url)
  const hasFlagship = features.flagship.title !== ''
  const showFeatures = hasFlagship || features.items.length > 0
  const showSteps = steps.items.length > 0
  const showHelp = help.show && helpLinks.length > 0
  const showClosing = closing.heading !== ''

  return (
    <div className="pb-24">
      <section
        aria-labelledby={`${ids}-hero`}
        className="relative overflow-hidden bg-[radial-gradient(ellipse_at_80%_20%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_60%)]"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-12 px-4 py-16 sm:px-6 md:py-24">
          <div className="flex min-w-0 flex-[1_1_26rem] flex-col gap-5">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt=""
                  className="h-14 w-14 rounded-xl border border-border bg-card object-contain p-1.5"
                />
              ) : (
                <span
                  aria-hidden
                  className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-xl font-semibold text-primary-foreground"
                >
                  {workspaceName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="text-sm text-muted-foreground">
                {forkMessage(intl, 'fork.about.hero.about', 'About')}{' '}
                <span className="font-semibold text-foreground">{workspaceName}</span>
              </span>
            </div>
            <h1
              id={`${ids}-hero`}
              className="font-heading text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-foreground text-balance md:text-5xl lg:text-[3.5rem]"
            >
              {hero.headline || workspaceName}
            </h1>
            {hero.summary ? (
              <p className="max-w-xl text-lg text-muted-foreground">{hero.summary}</p>
            ) : null}
            {isCompleteButton(hero.primary) || isCompleteButton(hero.secondary) ? (
              <div className="flex flex-wrap gap-3">
                {isCompleteButton(hero.primary) ? (
                  <Button asChild size="lg">
                    <AboutLink button={hero.primary}>{hero.primary.label}</AboutLink>
                  </Button>
                ) : null}
                {isCompleteButton(hero.secondary) ? (
                  <Button asChild size="lg" variant="outline">
                    <AboutLink button={hero.secondary}>{hero.secondary.label}</AboutLink>
                  </Button>
                ) : null}
              </div>
            ) : null}
            {hero.proofPoints.length > 0 ? (
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {hero.proofPoints.map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <CheckIcon aria-hidden className="h-4 w-4 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {heroImage ? (
            <div className="min-w-0 flex-[1_1_30rem] rounded-2xl border border-border bg-card p-2.5 shadow-sm">
              <img
                src={heroImage}
                alt={hero.imageAlt}
                className="aspect-[4/3] w-full rounded-xl object-contain"
              />
            </div>
          ) : null}
        </div>
      </section>

      {customers.show && customerLogos.length > 0 ? (
        <section aria-labelledby={`${ids}-customers`} className="border-y border-border">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-5 px-4 py-7 sm:px-6">
            <h2 id={`${ids}-customers`} className="text-sm font-normal text-muted-foreground">
              {customers.heading}
            </h2>
            <ul className="flex flex-wrap items-center gap-x-10 gap-y-5">
              {customerLogos.map((logo) => (
                <li key={logo.key}>
                  <img
                    src={logo.url}
                    alt={logo.name}
                    className="h-8 w-auto max-w-36 object-contain"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {showFeatures ? (
        <section
          aria-labelledby={`${ids}-features`}
          className="mx-auto max-w-6xl px-4 pt-24 sm:px-6"
        >
          <div className="mx-auto mb-12 flex max-w-2xl flex-col items-center gap-3 text-center">
            <Eyebrow>{features.eyebrow}</Eyebrow>
            <h2
              id={`${ids}-features`}
              className="font-heading text-3xl font-semibold tracking-[-0.02em] text-foreground text-balance md:text-4xl"
            >
              {features.heading || features.eyebrow}
            </h2>
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {hasFlagship ? (
              <li
                className={cn(
                  'flex flex-col gap-5 rounded-2xl border border-border bg-card p-7',
                  features.items.length >= 2 && 'md:col-span-2 md:row-span-2',
                  features.items.length < 2 && 'md:col-span-3'
                )}
              >
                <div>
                  <h3 className="text-xl font-semibold text-foreground">
                    {features.flagship.title}
                  </h3>
                  {features.flagship.description ? (
                    <p className="mt-1.5 max-w-xl text-[15px] text-muted-foreground">
                      {features.flagship.description}
                    </p>
                  ) : null}
                </div>
                {flagshipImage ? (
                  <img
                    src={flagshipImage}
                    alt={features.flagship.imageAlt}
                    className="min-h-0 w-full flex-1 rounded-xl border border-border/60 object-contain"
                  />
                ) : null}
              </li>
            ) : null}
            {features.items.map((item, index) => (
              <li
                key={`${item.title}-${index}`}
                className="rounded-2xl border border-border bg-card p-6"
              >
                <FeatureIcon icon={item.icon} />
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                {item.description ? (
                  <p className="mt-1.5 text-sm text-muted-foreground">{item.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {showSteps ? (
        <section
          aria-labelledby={`${ids}-steps`}
          className="mt-24 border-t border-border bg-muted/30"
        >
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <Eyebrow>{steps.eyebrow}</Eyebrow>
            <h2
              id={`${ids}-steps`}
              className="mb-12 mt-3 font-heading text-3xl font-semibold tracking-[-0.02em] text-foreground text-balance md:text-4xl"
            >
              {steps.heading || steps.eyebrow}
            </h2>
            <ol className="grid gap-8 md:grid-flow-col md:auto-cols-fr">
              {steps.items.map((step, index) => (
                <li key={`${step.title}-${index}`} className="border-t border-border pt-6">
                  <span
                    aria-hidden
                    className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-primary-foreground"
                  >
                    {index + 1}
                  </span>
                  <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
                  {step.description ? (
                    <p className="mt-1.5 text-[15px] text-muted-foreground">{step.description}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {showHelp ? (
        <section
          aria-labelledby={`${ids}-help`}
          className="mx-auto flex max-w-6xl flex-wrap gap-12 px-4 pt-24 sm:px-6"
        >
          <div className="flex min-w-0 flex-[1_1_18rem] flex-col gap-3">
            <Eyebrow>{forkMessage(intl, 'fork.about.help.eyebrow', 'Help and updates')}</Eyebrow>
            <h2
              id={`${ids}-help`}
              className="font-heading text-3xl font-semibold tracking-[-0.02em] text-foreground text-balance"
            >
              {help.heading}
            </h2>
            {help.summary ? <p className="text-muted-foreground">{help.summary}</p> : null}
          </div>
          <ul className="min-w-0 flex-[2_1_32rem] divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {helpLinks.map((link) => (
              <li key={link.id}>
                <SectionLink
                  to={link.to}
                  className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="w-40 shrink-0 text-[15px] font-semibold text-foreground">
                    {link.label}
                  </span>
                  <span className="min-w-0 flex-1 text-sm text-muted-foreground">{link.blurb}</span>
                  <ArrowRightIcon
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                  />
                </SectionLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {showClosing ? (
        <section
          aria-labelledby={`${ids}-closing`}
          className="mx-auto max-w-6xl px-4 pt-24 sm:px-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-7 rounded-2xl bg-primary px-8 py-12 text-primary-foreground md:px-12">
            <div className="max-w-xl">
              <h2
                id={`${ids}-closing`}
                className="font-heading text-3xl font-bold tracking-[-0.02em] text-balance md:text-4xl"
              >
                {closing.heading}
              </h2>
              {closing.summary ? (
                <p className="mt-2 text-lg opacity-85">{closing.summary}</p>
              ) : null}
            </div>
            {isCompleteButton(closing.primary) || isCompleteButton(closing.secondary) ? (
              <div className="flex flex-wrap gap-3">
                {isCompleteButton(closing.primary) ? (
                  <Button
                    asChild
                    size="lg"
                    className="bg-primary-foreground text-primary hover:bg-primary-foreground/90"
                  >
                    <AboutLink button={closing.primary}>{closing.primary.label}</AboutLink>
                  </Button>
                ) : null}
                {isCompleteButton(closing.secondary) ? (
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-primary-foreground/70 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  >
                    <AboutLink button={closing.secondary}>{closing.secondary.label}</AboutLink>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}
