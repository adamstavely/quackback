import type { AboutConfig } from './schema'

/**
 * The About page as the portal reads it: the saved config with each image key
 * turned into a URL. Keys stay out of what the portal receives.
 */
export interface AboutPageContent {
  config: AboutConfig
  /** Storage key → public URL, for every image the config holds. */
  images: Record<string, string>
}

export type AboutPage = { status: 'off' } | { status: 'ok'; content: AboutPageContent }

/** What the portal header needs: whether to show the About tab, and its text. */
export type AboutNav = { label: string } | null

/** What the admin page reads. */
export interface AboutAdminData {
  enabled: boolean
  config: AboutConfig
  images: Record<string, string>
}

/** The URL for an image key, or null when it has none (or storage is off). */
export function aboutImageUrl(
  images: Record<string, string>,
  key: string | null | undefined
): string | null {
  return key ? (images[key] ?? null) : null
}

/** Whether a button has both halves, so a half-filled one is left off. */
export function isCompleteButton(button: { label: string; href: string }): boolean {
  return button.label.trim() !== '' && button.href.trim() !== ''
}
