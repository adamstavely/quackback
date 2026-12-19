import { useEffect, useId, useState, type FormEvent, type ReactElement } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { toast } from 'sonner'
import { PlusIcon } from '@heroicons/react/24/outline'
import { AdminFilterLayout } from '@/components/admin/admin-filter-layout'
import { FilterSection } from '@/components/shared/filter-section'
import { MENU_ROW } from '@/components/ui/menu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { usePermission } from '@/lib/client/hooks/use-permission'
import { useBaseUrl } from '@/lib/client/hooks/use-root-context'
import { aboutQueries, useSetAboutEnabled, useUpdateAboutConfig } from '@/lib/client/fork/about'
import { toastError } from '@/lib/client/error-notice'
import { errorText } from '@/lib/client/error-text'
import {
  ABOUT_ICONS,
  ABOUT_LIMITS,
  type AboutConfig,
  type AboutIcon,
} from '@/lib/shared/fork/about/schema'
import { aboutImageUrl } from '@/lib/shared/fork/about/portal'
import { PERMISSIONS } from '@/lib/shared/permissions'
import { cn } from '@/lib/shared/utils'
import {
  AboutSection,
  ButtonFields,
  ImageField,
  RowControls,
  TextField,
  moved,
} from './about-fields'

const SECTIONS = [
  ['about-page', 'Page'],
  ['about-hero', 'Hero'],
  ['about-customers', 'Customers'],
  ['about-features', 'Key features'],
  ['about-steps', 'How it works'],
  ['about-help', 'Help and updates'],
  ['about-closing', 'Closing'],
] as const

const ICON_LABELS: Record<AboutIcon, string> = {
  bolt: 'Lightning bolt',
  chart: 'Chart',
  users: 'People',
  shield: 'Shield',
  puzzle: 'Puzzle piece',
  sparkles: 'Sparkles',
  clock: 'Clock',
  globe: 'Globe',
  chat: 'Chat',
  lock: 'Lock',
  cog: 'Cog',
  rocket: 'Rocket',
}

/**
 * Admin home for the About page (plans/v2/80-about-page.md §5). The content is
 * one form saved as a whole; the switch that shows the page saves at once.
 * Editing needs the branding permission, the switch `settings.manage`; the
 * server checks both.
 */
export function AboutAdmin(): ReactElement {
  const canView = usePermission(PERMISSIONS.SETTINGS_BRANDING)
  const { data, isLoading } = useQuery({ ...aboutQueries.admin(), enabled: canView })

  if (!canView) {
    return (
      <AdminFilterLayout headerTitle="About page" filters={null}>
        <p className="p-6 text-sm text-muted-foreground">
          You don’t have access to the About page. Ask a workspace admin for the branding
          permission.
        </p>
      </AdminFilterLayout>
    )
  }

  const nav = (
    <nav aria-label="About page sections" className="flex h-full flex-col">
      <FilterSection title="Sections">
        <ul className="space-y-1">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={cn(
                  MENU_ROW,
                  'w-full text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
                )}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </FilterSection>
    </nav>
  )

  return (
    <AdminFilterLayout headerTitle="About page" filters={nav}>
      <div className="flex w-full max-w-4xl flex-1 flex-col gap-4">
        {isLoading || !data ? (
          <Skeleton className="h-48 w-full rounded-panel" />
        ) : (
          <AboutEditor enabled={data.enabled} config={data.config} images={data.images} />
        )}
      </div>
    </AdminFilterLayout>
  )
}

/** What the form saves: blank proof points and untitled rows are dropped, not refused. */
export function normalised(config: AboutConfig): AboutConfig {
  return {
    ...config,
    hero: {
      ...config.hero,
      proofPoints: config.hero.proofPoints.map((p) => p.trim()).filter((p) => p !== ''),
    },
    customers: {
      ...config.customers,
      logos: config.customers.logos.map((l) => ({ ...l, name: l.name.trim() || 'Customer' })),
    },
    features: {
      ...config.features,
      items: config.features.items.filter((item) => item.title.trim() !== ''),
    },
    steps: {
      ...config.steps,
      items: config.steps.items.filter((step) => step.title.trim() !== ''),
    },
  }
}

function AboutEditor({
  enabled,
  config,
  images: savedImages,
}: {
  enabled: boolean
  config: AboutConfig
  images: Record<string, string>
}): ReactElement {
  const ids = useId()
  const baseUrl = useBaseUrl()
  const canToggle = usePermission(PERMISSIONS.SETTINGS_MANAGE)
  const setEnabled = useSetAboutEnabled()
  const update = useUpdateAboutConfig()
  const [draft, setDraft] = useState<AboutConfig>(config)
  const [images, setImages] = useState<Record<string, string>>(savedImages)
  const [error, setError] = useState<string | null>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(config)

  useEffect(() => setImages((current) => ({ ...savedImages, ...current })), [savedImages])

  const patch = <K extends keyof AboutConfig>(key: K, value: Partial<AboutConfig[K]>) =>
    setDraft((current) => ({ ...current, [key]: { ...(current[key] as object), ...value } }))
  const remember = (key: string, url: string) =>
    setImages((current) => ({ ...current, [key]: url }))
  const url = (key: string | null) => aboutImageUrl(images, key)

  const save = (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    update.mutate(normalised(draft), {
      onSuccess: () => toast.success('About page saved'),
      onError: (err) => setError(errorText(err, 'Could not save')),
    })
  }

  const { hero, customers, features, steps, help, closing } = draft

  return (
    <form
      onSubmit={save}
      className="flex flex-col gap-4 pb-24"
      aria-describedby={error ? `${ids}-error` : undefined}
    >
      <AboutSection
        id="about-page"
        title="About page"
        description="A page about your product, for people who find this portal first."
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${ids}-enabled`}>Show the page in the portal</Label>
            <p id={`${ids}-enabled-hint`} className="text-xs text-muted-foreground">
              {canToggle
                ? 'Everyone who can open the portal sees it at /about, and its tab comes first in the header.'
                : 'Only workspace admins can turn the page on or off.'}
            </p>
          </div>
          <Switch
            id={`${ids}-enabled`}
            checked={enabled}
            disabled={!canToggle || setEnabled.isPending}
            aria-describedby={`${ids}-enabled-hint`}
            onCheckedChange={(checked) =>
              setEnabled.mutate(checked, {
                onSuccess: () => toast.success(checked ? 'Page turned on' : 'Page turned off'),
                onError: (err) => toastError(err, 'Could not change it'),
              })
            }
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Header tab text"
            maxLength={30}
            value={draft.navLabel}
            onChange={(navLabel) => setDraft((current) => ({ ...current, navLabel }))}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          To give the page its own address, like about.example.com, add a domain for{' '}
          <span className="font-medium text-foreground">About</span> in{' '}
          <Link
            to="/admin/settings/portal"
            search={{ tab: 'custom-domains' }}
            className="font-medium text-foreground underline underline-offset-4"
          >
            Settings › Portal › Custom domains
          </Link>
          .
          {enabled && baseUrl ? (
            <>
              {' '}
              <a
                href={`${baseUrl.replace(/\/$/, '')}/about`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline underline-offset-4"
              >
                View the page
              </a>
              .
            </>
          ) : null}
        </p>
      </AboutSection>

      <AboutSection id="about-hero" title="Hero" description="The top of the page.">
        <ImageField
          label="Logo"
          hint="Leave empty to use the workspace logo."
          imageKey={hero.logoKey}
          url={url(hero.logoKey)}
          previewClassName="h-16 w-16"
          onUploaded={(key, link) => {
            remember(key, link)
            patch('hero', { logoKey: key })
          }}
          onRemove={() => patch('hero', { logoKey: null })}
        />
        <TextField
          label="Headline"
          maxLength={120}
          hint="One line on what the product does. Leave empty to show the workspace name."
          value={hero.headline}
          onChange={(headline) => patch('hero', { headline })}
        />
        <TextField
          label="Summary"
          multiline
          maxLength={400}
          value={hero.summary}
          onChange={(summary) => patch('hero', { summary })}
        />
        <ButtonFields
          legend="Main button"
          value={hero.primary}
          onChange={(primary) => patch('hero', { primary })}
        />
        <ButtonFields
          legend="Second button"
          value={hero.secondary}
          onChange={(secondary) => patch('hero', { secondary })}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">
            Proof points (up to {ABOUT_LIMITS.proofPoints})
          </legend>
          {Array.from({ length: ABOUT_LIMITS.proofPoints }, (_, index) => (
            <Input
              key={index}
              aria-label={`Proof point ${index + 1}`}
              maxLength={80}
              value={hero.proofPoints[index] ?? ''}
              onChange={(e) => {
                const next = Array.from({ length: ABOUT_LIMITS.proofPoints }, (_, i) =>
                  i === index ? e.target.value : (hero.proofPoints[i] ?? '')
                )
                // Blank boxes stay while editing so the others keep their place; save drops them.
                patch('hero', { proofPoints: next })
              }}
            />
          ))}
        </fieldset>
        <ImageField
          label="Screenshot"
          imageKey={hero.imageKey}
          url={url(hero.imageKey)}
          onUploaded={(key, link) => {
            remember(key, link)
            patch('hero', { imageKey: key })
          }}
          onRemove={() => patch('hero', { imageKey: null, imageAlt: '' })}
        />
        {hero.imageKey ? (
          <TextField
            label="Screenshot description"
            hint="Read out by screen readers in place of the image."
            maxLength={200}
            value={hero.imageAlt}
            onChange={(imageAlt) => patch('hero', { imageAlt })}
          />
        ) : null}
      </AboutSection>

      <AboutSection
        id="about-customers"
        title="Customers"
        description="A strip of customer logos under the hero."
      >
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={`${ids}-customers`}>Show customer logos</Label>
          <Switch
            id={`${ids}-customers`}
            checked={customers.show}
            onCheckedChange={(show) => patch('customers', { show })}
          />
        </div>
        <TextField
          label="Heading"
          maxLength={60}
          value={customers.heading}
          onChange={(heading) => patch('customers', { heading })}
        />
        <ul className="flex flex-col gap-3">
          {customers.logos.map((logo, index) => (
            <li
              key={logo.key}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-border/60 p-3"
            >
              <img
                src={url(logo.key) ?? undefined}
                alt=""
                className="h-10 w-24 shrink-0 rounded border border-border/60 object-contain"
              />
              <div className="min-w-0 flex-1">
                <TextField
                  label="Company name"
                  hint="Read out by screen readers."
                  maxLength={80}
                  value={logo.name}
                  onChange={(name) =>
                    patch('customers', {
                      logos: customers.logos.map((l, i) => (i === index ? { ...l, name } : l)),
                    })
                  }
                />
              </div>
              <RowControls
                name={logo.name || 'logo'}
                index={index}
                count={customers.logos.length}
                onMove={(from, to) =>
                  patch('customers', { logos: moved(customers.logos, from, to) })
                }
                onRemove={(at) =>
                  patch('customers', { logos: customers.logos.filter((_, i) => i !== at) })
                }
              />
            </li>
          ))}
        </ul>
        {customers.logos.length < ABOUT_LIMITS.customerLogos ? (
          <ImageField
            label="Customer logo"
            imageKey={null}
            url={null}
            onUploaded={(key, link) => {
              remember(key, link)
              patch('customers', { logos: [...customers.logos, { key, name: 'Customer' }] })
            }}
            onRemove={() => undefined}
          />
        ) : null}
      </AboutSection>

      <AboutSection id="about-features" title="Key features">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Label"
            maxLength={40}
            value={features.eyebrow}
            onChange={(eyebrow) => patch('features', { eyebrow })}
          />
          <TextField
            label="Heading"
            maxLength={120}
            value={features.heading}
            onChange={(heading) => patch('features', { heading })}
          />
        </div>
        <fieldset className="flex flex-col gap-3 rounded-lg border border-border/60 p-3">
          <legend className="px-1 text-sm font-medium text-foreground">Flagship feature</legend>
          <TextField
            label="Title"
            hint="Shown as a large card. Leave empty to skip it."
            maxLength={80}
            value={features.flagship.title}
            onChange={(title) => patch('features', { flagship: { ...features.flagship, title } })}
          />
          <TextField
            label="Description"
            multiline
            maxLength={300}
            value={features.flagship.description}
            onChange={(description) =>
              patch('features', { flagship: { ...features.flagship, description } })
            }
          />
          <ImageField
            label="Screenshot"
            imageKey={features.flagship.imageKey}
            url={url(features.flagship.imageKey)}
            onUploaded={(key, link) => {
              remember(key, link)
              patch('features', { flagship: { ...features.flagship, imageKey: key } })
            }}
            onRemove={() =>
              patch('features', {
                flagship: { ...features.flagship, imageKey: null, imageAlt: '' },
              })
            }
          />
          {features.flagship.imageKey ? (
            <TextField
              label="Screenshot description"
              hint="Read out by screen readers in place of the image."
              maxLength={200}
              value={features.flagship.imageAlt}
              onChange={(imageAlt) =>
                patch('features', { flagship: { ...features.flagship, imageAlt } })
              }
            />
          ) : null}
        </fieldset>
        <ul className="flex flex-col gap-3">
          {features.items.map((item, index) => {
            const setItem = (value: Partial<typeof item>) =>
              patch('features', {
                items: features.items.map((f, i) => (i === index ? { ...f, ...value } : f)),
              })
            return (
              <li
                key={index}
                className="flex flex-col gap-3 rounded-lg border border-border/60 p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">Feature {index + 1}</span>
                  <RowControls
                    name={`feature ${index + 1}`}
                    index={index}
                    count={features.items.length}
                    onMove={(from, to) =>
                      patch('features', { items: moved(features.items, from, to) })
                    }
                    onRemove={(at) =>
                      patch('features', { items: features.items.filter((_, i) => i !== at) })
                    }
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${ids}-icon-${index}`}>Icon</Label>
                    <Select
                      value={item.icon}
                      onValueChange={(icon) => setItem({ icon: icon as AboutIcon })}
                    >
                      <SelectTrigger id={`${ids}-icon-${index}`} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ABOUT_ICONS.map((icon) => (
                          <SelectItem key={icon} value={icon}>
                            {ICON_LABELS[icon]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <TextField
                    label="Title"
                    maxLength={80}
                    value={item.title}
                    onChange={(title) => setItem({ title })}
                  />
                </div>
                <TextField
                  label="Description"
                  multiline
                  maxLength={240}
                  value={item.description}
                  onChange={(description) => setItem({ description })}
                />
              </li>
            )
          })}
        </ul>
        {features.items.length < ABOUT_LIMITS.features ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() =>
              patch('features', {
                items: [
                  ...features.items,
                  { icon: 'sparkles', title: 'New feature', description: '' },
                ],
              })
            }
          >
            <PlusIcon aria-hidden className="h-4 w-4" />
            Add a feature
          </Button>
        ) : null}
      </AboutSection>

      <AboutSection
        id="about-steps"
        title="How it works"
        description="Numbered steps. Leave empty to skip the section."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Label"
            maxLength={40}
            value={steps.eyebrow}
            onChange={(eyebrow) => patch('steps', { eyebrow })}
          />
          <TextField
            label="Heading"
            maxLength={120}
            value={steps.heading}
            onChange={(heading) => patch('steps', { heading })}
          />
        </div>
        <ol className="flex flex-col gap-3">
          {steps.items.map((step, index) => {
            const setStep = (value: Partial<typeof step>) =>
              patch('steps', {
                items: steps.items.map((s, i) => (i === index ? { ...s, ...value } : s)),
              })
            return (
              <li
                key={index}
                className="flex flex-col gap-3 rounded-lg border border-border/60 p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">Step {index + 1}</span>
                  <RowControls
                    name={`step ${index + 1}`}
                    index={index}
                    count={steps.items.length}
                    onMove={(from, to) => patch('steps', { items: moved(steps.items, from, to) })}
                    onRemove={(at) =>
                      patch('steps', { items: steps.items.filter((_, i) => i !== at) })
                    }
                  />
                </div>
                <TextField
                  label="Title"
                  maxLength={80}
                  value={step.title}
                  onChange={(title) => setStep({ title })}
                />
                <TextField
                  label="Description"
                  maxLength={240}
                  value={step.description}
                  onChange={(description) => setStep({ description })}
                />
              </li>
            )
          })}
        </ol>
        {steps.items.length < ABOUT_LIMITS.steps ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() =>
              patch('steps', {
                items: [
                  ...steps.items,
                  { title: `Step ${steps.items.length + 1}`, description: '' },
                ],
              })
            }
          >
            <PlusIcon aria-hidden className="h-4 w-4" />
            Add a step
          </Button>
        ) : null}
      </AboutSection>

      <AboutSection
        id="about-help"
        title="Help and updates"
        description="Links to the other portal pages this visitor can open, filled in for you."
      >
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={`${ids}-help`}>Show the links</Label>
          <Switch
            id={`${ids}-help`}
            checked={help.show}
            onCheckedChange={(show) => patch('help', { show })}
          />
        </div>
        <TextField
          label="Heading"
          maxLength={120}
          value={help.heading}
          onChange={(heading) => patch('help', { heading })}
        />
        <TextField
          label="Summary"
          maxLength={240}
          value={help.summary}
          onChange={(summary) => patch('help', { summary })}
        />
      </AboutSection>

      <AboutSection
        id="about-closing"
        title="Closing"
        description="A call to action at the end. Leave the heading empty to skip it."
      >
        <TextField
          label="Heading"
          maxLength={120}
          value={closing.heading}
          onChange={(heading) => patch('closing', { heading })}
        />
        <TextField
          label="Summary"
          maxLength={240}
          value={closing.summary}
          onChange={(summary) => patch('closing', { summary })}
        />
        <ButtonFields
          legend="Main button"
          value={closing.primary}
          onChange={(primary) => patch('closing', { primary })}
        />
        <ButtonFields
          legend="Second button"
          value={closing.secondary}
          onChange={(secondary) => patch('closing', { secondary })}
        />
      </AboutSection>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-1 py-3 backdrop-blur">
        <Button type="submit" disabled={!dirty || update.isPending}>
          {update.isPending ? 'Saving…' : 'Save changes'}
        </Button>
        {dirty ? (
          <Button type="button" variant="ghost" onClick={() => setDraft(config)}>
            Discard changes
          </Button>
        ) : (
          <span className="text-sm text-muted-foreground">All changes saved</span>
        )}
        {error ? (
          <p id={`${ids}-error`} role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </form>
  )
}
