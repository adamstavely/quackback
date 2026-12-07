import { useSectionLinks, useSessionContext } from '@/lib/client/hooks/use-root-context'
import { crossSectionHref } from '@/lib/shared/fork/cross-section'

export function useCrossSectionHref(path: string): string | null {
  const links = useSectionLinks()
  const signedIn = useSessionContext()?.user != null
  return crossSectionHref(path, links, { signedIn })
}
