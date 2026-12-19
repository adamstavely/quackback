import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { z } from 'zod'
import { PERMISSIONS } from '@/lib/shared/permissions'
import { aboutConfigSchema } from '@/lib/shared/fork/about/schema'
import { actorFromAuth } from '@/lib/server/audit/log'
import {
  getAboutAdminData,
  setAboutEnabled,
  updateAboutConfig,
  type AboutWriter,
} from '@/lib/server/fork/about/about.service'
import { requireAuth, type AuthContext } from '../auth-helpers'

/**
 * Admin server functions for the About page (plans/v2/80-about-page.md §5).
 * The page is part of the portal's look, so reading and editing it need the
 * branding permission; turning it on or off is a workspace setting
 * (`settings.manage`), as for Trust and announcements.
 */

function writerFrom(auth: AuthContext): AboutWriter {
  return {
    principalId: auth.principal.id,
    audit: actorFromAuth(auth),
    headers: getRequestHeaders(),
  }
}

export const getAboutAdminFn = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAuth({ permission: PERMISSIONS.SETTINGS_BRANDING })
  return getAboutAdminData()
})

export const updateAboutConfigFn = createServerFn({ method: 'POST' })
  .validator(aboutConfigSchema)
  .handler(async ({ data }) => {
    const auth = await requireAuth({ permission: PERMISSIONS.SETTINGS_BRANDING })
    return updateAboutConfig(writerFrom(auth), data)
  })

export const setAboutEnabledFn = createServerFn({ method: 'POST' })
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data }) => {
    const auth = await requireAuth({ permission: PERMISSIONS.SETTINGS_MANAGE })
    return setAboutEnabled(writerFrom(auth), data.enabled)
  })

/**
 * A presigned upload for an About page image (logo, screenshot, customer
 * logo). Images go under the public `portal-images/` prefix, the only prefix
 * the page's config accepts, and through upstream's upload proxy, which checks
 * the bytes against the declared type.
 */
export const getAboutImageUploadUrlFn = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      filename: z.string().min(1).max(255),
      contentType: z.string().min(1).max(100),
      fileSize: z.number().int().positive(),
    })
  )
  .handler(async ({ data }) => {
    await requireAuth({ permission: PERMISSIONS.SETTINGS_BRANDING })
    const { isS3Usable, generatePresignedUploadUrl, generateStorageKey, isAllowedImageType } =
      await import('@/lib/server/storage/s3')
    const { MAX_FILE_SIZE } = await import('@/lib/shared/storage-config')
    const { nameForMediaType } = await import('@/lib/shared/files/file-types')
    const { ServiceUnavailableError, ValidationError } = await import('@/lib/shared/errors')
    if (!isS3Usable()) {
      throw new ServiceUnavailableError(
        'STORAGE_NOT_CONFIGURED',
        'File storage is not configured. Contact your administrator.'
      )
    }
    if (data.fileSize > MAX_FILE_SIZE) {
      throw new ValidationError('FILE_TOO_LARGE', 'Images can be up to 5 MB.')
    }
    if (!isAllowedImageType(data.contentType)) {
      throw new ValidationError('INVALID_FILE_TYPE', 'Use a JPEG, PNG, GIF or WebP image.')
    }
    const key = generateStorageKey(
      'portal-images',
      nameForMediaType(data.filename, data.contentType)
    )
    return generatePresignedUploadUrl(key, data.contentType)
  })
