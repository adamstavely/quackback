import type { ReactElement } from 'react'
import { ChatBubbleLeftRightIcon, MapIcon, MegaphoneIcon } from '@heroicons/react/24/solid'
import { useIntl } from 'react-intl'

import { HelpCenterHero } from '@/components/help-center/help-center-hero'
import { HelpCenterHeroSearch } from '@/components/help-center/help-center-search'
import { HubActionCard } from './hub-action-card'
import { HubFeedbackCard, type HubFeedbackItem } from './hub-feedback-card'
import { HubRequestsCard, type HubRequest } from './hub-requests-card'
import { HubStatusCard, type HubStatusComponent } from './hub-status-card'
import { HubTrustCard } from './hub-trust-card'
import type { TrustHubSummary } from '@/lib/server/functions/fork/trust-portal'
import { forkMessage } from '@/lib/shared/fork/copy'

interface HubPageProps {
  workspaceName: string
  askAiEnabled: boolean
  requests: HubRequest[]
  feedback: HubFeedbackItem[]
  status: {
    enabled: boolean
    hasIssue: boolean
    headline: string
    detail?: string | null
    components: HubStatusComponent[]
    maintenanceStartsAt?: string | null
    maintenanceEndsAt?: string | null
  }
  /** Set when Trust & Security is on (plan 70): a short status card, then the trust card. */
  trust?: { summary: TrustHubSummary | null } | null
  onRate: (conversationId: string, score: number) => Promise<void>
}

/**
 * The help hub: find an answer, ask for help, then track what you asked for.
 *
 * Composed from the platform's own components — the help-center hero and
 * search, shared cards, badges and buttons — so branding, theming and keyboard
 * behaviour come from the same place as the rest of the portal. Landmarks and
 * headings give the page a single outline: one `h1` in the hero, one `h2` per
 * region (SC 1.3.1, SC 2.4.6).
 */
export function HubPage({
  workspaceName,
  askAiEnabled,
  requests,
  feedback,
  status,
  trust,
  onRate,
}: HubPageProps): ReactElement {
  const intl = useIntl()

  return (
    <div className="flex flex-col">
      <HelpCenterHero
        variant="home"
        title={forkMessage(intl, 'portal.forkHub.hero.title', 'How can we help?', {
          workspaceName,
        })}
        description={forkMessage(
          intl,
          'portal.forkHub.hero.description',
          'Search the guides, ask a question, or pick up where you left off.'
        )}
      >
        <HelpCenterHeroSearch askAiEnabled={askAiEnabled} />
      </HelpCenterHero>

      {/* The hero keeps generous padding for the help center; the hub pulls its
          content up into it so the cards sit close under the search. `relative`
          paints them above the hero's background, and the search dropdown
          (z-10 in the hero) still opens over them. */}
      <div className="relative mx-auto -mt-6 flex w-full max-w-6xl flex-col gap-10 px-4 pb-10 sm:-mt-12 sm:px-6">
        <section
          aria-labelledby="hub-actions-heading"
          className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3"
        >
          <h2 id="hub-actions-heading" className="sr-only">
            {forkMessage(
              intl,
              'portal.forkHub.actions.heading',
              'Get help and keep up with changes'
            )}
          </h2>
          {/* One grid for both columns, so card edges line up across them: the
              status card sits beside the first action card and the Trust card
              spans the other two. Each card fills its cell. */}
          <HubActionCard
            primary
            className="lg:col-span-2 lg:col-start-1 lg:row-start-1"
            icon={ChatBubbleLeftRightIcon}
            to="/support"
            title={forkMessage(intl, 'portal.forkHub.chat.title', 'Start a chat')}
            description={forkMessage(
              intl,
              'portal.forkHub.chat.description',
              'Quick questions, answered by the support team.'
            )}
            cta={forkMessage(intl, 'portal.forkHub.chat.cta', 'Chat now')}
          />
          <HubActionCard
            icon={MegaphoneIcon}
            to="/changelog"
            className="lg:col-span-2 lg:col-start-1 lg:row-start-2"
            title={forkMessage(intl, 'portal.forkHub.changelog.title', 'Release notes')}
            description={forkMessage(
              intl,
              'portal.forkHub.changelog.description',
              'What shipped recently, and what changed.'
            )}
            cta={forkMessage(intl, 'portal.forkHub.changelog.cta', 'View changelog')}
          />
          <HubActionCard
            icon={MapIcon}
            to="/roadmap"
            className="lg:col-span-2 lg:col-start-1 lg:row-start-3"
            title={forkMessage(intl, 'portal.forkHub.roadmap.title', 'Roadmap')}
            description={forkMessage(
              intl,
              'portal.forkHub.roadmap.description',
              'What the team is working on next.'
            )}
            cta={forkMessage(intl, 'portal.forkHub.roadmap.cta', 'View roadmap')}
          />
          {trust && status.enabled ? (
            <HubStatusCard
              compact
              className="lg:col-start-3 lg:row-start-1"
              hasIssue={status.hasIssue}
              headline={status.headline}
              detail={status.detail}
              components={status.components}
              maintenanceStartsAt={status.maintenanceStartsAt}
              maintenanceEndsAt={status.maintenanceEndsAt}
            />
          ) : null}
          {trust ? (
            <HubTrustCard
              summary={trust.summary}
              className={
                status.enabled
                  ? 'lg:col-start-3 lg:row-span-2 lg:row-start-2'
                  : 'lg:col-start-3 lg:row-span-3 lg:row-start-1'
              }
            />
          ) : status.enabled ? (
            <HubStatusCard
              className="lg:col-start-3 lg:row-span-3 lg:row-start-1"
              hasIssue={status.hasIssue}
              headline={status.headline}
              detail={status.detail}
              components={status.components}
              maintenanceStartsAt={status.maintenanceStartsAt}
              maintenanceEndsAt={status.maintenanceEndsAt}
            />
          ) : null}
        </section>

        <section aria-labelledby="hub-track-heading" className="flex flex-col gap-5">
          <h2
            id="hub-track-heading"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            {forkMessage(intl, 'portal.forkHub.track.heading', 'Track your requests and feedback')}
          </h2>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <HubRequestsCard requests={requests} onRate={onRate} />
            <HubFeedbackCard items={feedback} />
          </div>
        </section>
      </div>
    </div>
  )
}
