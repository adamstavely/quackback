import type { PrincipalId } from '@quackback/ids'
import { db, type Transaction } from '@/lib/server/db'
import { recordAuditEventInTransaction, type AuditActor } from '@/lib/server/audit/log'
import { defineForkSetting } from '@/lib/server/fork/settings/fork-settings'
import {
  forgetForkFeatures,
  forkFeatures,
  isForkFeatureEnabled,
  setForkFeature,
} from '@/lib/server/fork/settings/features'
import {
  aboutConfigSchema,
  aboutImageKeys,
  type AboutConfig,
  type AboutConfigInput,
} from '@/lib/shared/fork/about/schema'
import type { AboutAdminData, AboutNav, AboutPageContent } from '@/lib/shared/fork/about/portal'

/**
 * The About page (plans/v2/80-about-page.md): one value in `fork_settings`
 * (`about`) and one feature flag (`features.about`). No tables of its own.
 */
export const aboutConfig = defineForkSetting('about', aboutConfigSchema)

export interface AboutWriter {
  principalId: PrincipalId
  audit: AuditActor
  headers?: Headers
}

async function audit(
  tx: Transaction,
  writer: AboutWriter,
  before: unknown,
  after: unknown
): Promise<void> {
  await recordAuditEventInTransaction(tx, {
    event: 'fork_about.config_updated',
    actor: writer.audit,
    headers: writer.headers,
    target: { type: 'fork_about', id: null },
    before,
    after,
    metadata: { principalId: writer.principalId },
  })
}

/** Public URLs for the config's images; a key storage cannot serve is left out. */
export async function resolveAboutImages(config: AboutConfig): Promise<Record<string, string>> {
  const keys = aboutImageKeys(config)
  if (keys.length === 0) return {}
  const { getPublicUrlOrNull } = await import('@/lib/server/storage/s3')
  const images: Record<string, string> = {}
  for (const key of keys) {
    const url = getPublicUrlOrNull(key)
    if (url) images[key] = url
  }
  return images
}

export async function getAboutAdminData(): Promise<AboutAdminData> {
  const [features, config] = await Promise.all([forkFeatures.read(), aboutConfig.read()])
  return { enabled: features.about, config, images: await resolveAboutImages(config) }
}

export async function updateAboutConfig(
  writer: AboutWriter,
  input: AboutConfigInput
): Promise<AboutConfig> {
  return db.transaction(async (tx) => {
    const before = await aboutConfig.read(tx)
    const after = await aboutConfig.write(input, writer.principalId, tx)
    await audit(tx, writer, before, after)
    return after
  })
}

/** Turning the page on or off is a workspace setting, like Trust and announcements. */
export async function setAboutEnabled(writer: AboutWriter, enabled: boolean): Promise<boolean> {
  const result = await db.transaction(async (tx) => {
    const { before, after } = await setForkFeature('about', enabled, writer.principalId, tx)
    await audit(tx, writer, { enabled: before.about }, { enabled })
    return after.about
  })
  forgetForkFeatures()
  return result
}

/** The portal page's content; the caller has already checked the flag. */
export async function buildAboutPageContent(): Promise<AboutPageContent> {
  const config = await aboutConfig.read()
  return { config, images: await resolveAboutImages(config) }
}

/** The header tab: null while the page is off (a cached flag read, so free when off). */
export async function getAboutNav(): Promise<AboutNav> {
  if (!(await isForkFeatureEnabled('about'))) return null
  const config = await aboutConfig.read()
  return { label: config.navLabel }
}
