import type { ComponentType, ReactElement, SVGProps } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { SectionLink } from '@/components/fork/portal/section-link'

interface HubActionCardProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  title: string
  description: string
  cta: string
  /** Internal destination, e.g. `/changelog`. */
  to: string
  /** The hub's single filled action; the rest are outlined. */
  primary?: boolean
  /** Grid placement on the hub; the card fills its cell. */
  className?: string
}

/**
 * One of the hub's action cards (start a chat, release notes, roadmap).
 *
 * The icon is decorative and the card has no click handler of its own, so the
 * only focus stop is the button: one tab stop per card, with its accessible
 * name in the button text rather than in surrounding markup.
 */
export function HubActionCard({
  icon: Icon,
  title,
  description,
  cta,
  to,
  primary = false,
  className,
}: HubActionCardProps): ReactElement {
  return (
    <Card className={className}>
      <CardContent className="flex flex-1 flex-wrap items-center gap-4 p-6">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius)] bg-primary/10">
          <Icon aria-hidden className="size-6 text-primary-ink" />
        </span>
        <span className="flex min-w-0 basis-32 flex-1 flex-col gap-0.5">
          <span className="text-base font-semibold text-foreground">{title}</span>
          <span className="text-[13px] leading-snug text-muted-foreground">{description}</span>
        </span>
        <Button
          asChild
          variant={primary ? 'default' : 'outline'}
          className="shrink-0 max-w-full whitespace-normal"
        >
          <SectionLink to={to}>{cta}</SectionLink>
        </Button>
      </CardContent>
    </Card>
  )
}
