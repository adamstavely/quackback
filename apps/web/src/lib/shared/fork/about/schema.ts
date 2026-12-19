import { z } from 'zod'

/**
 * What admins write on the About page (plans/v2/80-about-page.md §3). The
 * whole page is one value in `fork_settings.about`; every field has a default,
 * so an empty or older row still reads as a page. A section with nothing in it
 * is left off the portal page rather than shown empty.
 */

const text = (max: number) => z.string().trim().max(max).default('')

/**
 * A link a button points at: a full http(s) address or a path in this portal
 * (`/hc`). Anything else (`javascript:`, `//host`) is refused.
 */
export const aboutHrefSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => value === '' || /^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value),
    'Enter a full http(s) address or a path that starts with /'
  )
  .default('')

/**
 * An uploaded image: the storage key the upload returned. Only keys under the
 * public `portal-images/` prefix are accepted, so a saved page can never point
 * at a private object.
 */
export const ABOUT_IMAGE_PREFIX = 'portal-images/'
const imageKey = z
  .string()
  .max(300)
  .regex(/^portal-images\/[A-Za-z0-9._\-/]+$/, 'Not an About page image')
  .refine((key) => !key.includes('..'), 'Not an About page image')
export const aboutImageKeySchema = imageKey.nullable().default(null)

export const aboutButtonSchema = z.object({
  label: text(40),
  href: aboutHrefSchema,
})

/** The feature card icons an admin can pick from. */
export const ABOUT_ICONS = [
  'bolt',
  'chart',
  'users',
  'shield',
  'puzzle',
  'sparkles',
  'clock',
  'globe',
  'chat',
  'lock',
  'cog',
  'rocket',
] as const
export type AboutIcon = (typeof ABOUT_ICONS)[number]

export const ABOUT_LIMITS = {
  proofPoints: 3,
  customerLogos: 8,
  features: 5,
  steps: 4,
} as const

export const aboutConfigSchema = z.object({
  /** The header tab's text; the tab is always the first one while the page is on. */
  navLabel: z.string().trim().min(1).max(30).default('About'),
  hero: z
    .object({
      /** Null shows the workspace logo. */
      logoKey: aboutImageKeySchema,
      headline: text(120),
      summary: text(400),
      primary: aboutButtonSchema.prefault({}),
      secondary: aboutButtonSchema.prefault({}),
      proofPoints: z
        .array(z.string().trim().min(1).max(80))
        .max(ABOUT_LIMITS.proofPoints)
        .default([]),
      imageKey: aboutImageKeySchema,
      imageAlt: text(200),
    })
    .prefault({}),
  customers: z
    .object({
      show: z.boolean().default(false),
      heading: text(60).transform((value) => value || 'Used by teams at'),
      logos: z
        .array(z.object({ key: imageKey, name: z.string().trim().min(1).max(80) }))
        .max(ABOUT_LIMITS.customerLogos)
        .default([]),
    })
    .prefault({}),
  features: z
    .object({
      eyebrow: text(40).transform((value) => value || 'Key features'),
      heading: text(120),
      flagship: z
        .object({
          title: text(80),
          description: text(300),
          imageKey: aboutImageKeySchema,
          imageAlt: text(200),
        })
        .prefault({}),
      items: z
        .array(
          z.object({
            icon: z.enum(ABOUT_ICONS).default('sparkles'),
            title: z.string().trim().min(1).max(80),
            description: text(240),
          })
        )
        .max(ABOUT_LIMITS.features)
        .default([]),
    })
    .prefault({}),
  steps: z
    .object({
      eyebrow: text(40).transform((value) => value || 'How it works'),
      heading: text(120),
      items: z
        .array(z.object({ title: z.string().trim().min(1).max(80), description: text(240) }))
        .max(ABOUT_LIMITS.steps)
        .default([]),
    })
    .prefault({}),
  help: z
    .object({
      show: z.boolean().default(true),
      heading: text(120).transform((value) => value || 'Find answers, follow along'),
      summary: text(240),
    })
    .prefault({}),
  closing: z
    .object({
      heading: text(120),
      summary: text(240),
      primary: aboutButtonSchema.prefault({}),
      secondary: aboutButtonSchema.prefault({}),
    })
    .prefault({}),
})

export type AboutConfig = z.output<typeof aboutConfigSchema>
export type AboutConfigInput = z.input<typeof aboutConfigSchema>
export type AboutButton = z.output<typeof aboutButtonSchema>

/** Every image key a config holds, for resolving their URLs in one pass. */
export function aboutImageKeys(config: AboutConfig): string[] {
  return [
    config.hero.logoKey,
    config.hero.imageKey,
    config.features.flagship.imageKey,
    ...config.customers.logos.map((logo) => logo.key),
  ].filter((key): key is string => !!key)
}
