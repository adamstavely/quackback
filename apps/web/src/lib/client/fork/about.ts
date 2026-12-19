import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getAboutAdminFn,
  getAboutImageUploadUrlFn,
  setAboutEnabledFn,
  updateAboutConfigFn,
} from '@/lib/server/functions/fork/about'
import { getAboutPageFn } from '@/lib/server/functions/fork/about-portal'
import type { AboutConfigInput } from '@/lib/shared/fork/about/schema'

export const aboutKeys = {
  admin: () => ['fork', 'about', 'admin'] as const,
  page: () => ['fork', 'about', 'page'] as const,
  /** The header tab, read in `components/fork/portal/fork-nav-items.ts`. */
  nav: () => ['fork', 'about', 'nav'] as const,
}

export const aboutQueries = {
  admin: () =>
    queryOptions({
      queryKey: aboutKeys.admin(),
      queryFn: () => getAboutAdminFn(),
      staleTime: 15 * 1000,
    }),
  /** The portal page; read by the route loader. */
  page: () =>
    queryOptions({
      queryKey: aboutKeys.page(),
      queryFn: () => getAboutPageFn(),
      staleTime: 60 * 1000,
    }),
}

/** Every write changes what the admin page, the portal page and the header show. */
function useAboutWrite<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['fork', 'about'] }),
  })
}

export const useUpdateAboutConfig = () =>
  useAboutWrite((data: AboutConfigInput) => updateAboutConfigFn({ data }))

export const useSetAboutEnabled = () =>
  useAboutWrite((enabled: boolean) => setAboutEnabledFn({ data: { enabled } }))

/**
 * Upload one image for the About page and hand back its storage key and URL.
 * The key is what the config saves; the URL is for the editor's preview.
 */
export async function uploadAboutImage(file: File): Promise<{ key: string; url: string }> {
  const contentType = file.type || 'image/png'
  const upload = await getAboutImageUploadUrlFn({
    data: { filename: file.name || 'image.png', contentType, fileSize: file.size },
  })
  const response = await fetch(upload.uploadUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': contentType },
  })
  if (!response.ok) throw new Error('The image could not be uploaded')
  return { key: upload.key, url: upload.publicUrl }
}
