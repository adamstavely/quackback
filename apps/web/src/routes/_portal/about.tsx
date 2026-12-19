import { createFileRoute, notFound } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { aboutQueries } from '@/lib/client/fork/about'
import { AboutPageView } from '@/components/fork/about/portal/about-page'

/**
 * The portal's About page (plans/v2/80-about-page.md). A 404 while the
 * workspace has it off. Its own domain, when it has one, is upstream's
 * per-section domains with About as a fork section (seam T-22).
 */
export const Route = createFileRoute('/_portal/about')({
  loader: async ({ context }) => {
    const page = await context.queryClient.ensureQueryData(aboutQueries.page())
    if (page.status === 'off') throw notFound()
    const settings = context.settings
    return {
      workspaceName: settings?.name ?? 'Quackback',
      navLabel: page.content.config.navLabel,
      description: page.content.config.hero.summary,
    }
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `${loaderData.navLabel} - ${loaderData.workspaceName}` },
            ...(loaderData.description
              ? [{ name: 'description', content: loaderData.description }]
              : []),
          ],
        }
      : {},
  component: AboutRoute,
})

function AboutRoute() {
  const { data } = useQuery(aboutQueries.page())
  if (data?.status !== 'ok') return null
  return <AboutPageView content={data.content} />
}
