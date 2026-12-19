import { createFileRoute } from '@tanstack/react-router'
import { AboutAdmin } from '@/components/fork/about/admin/about-admin'
import { adminPageHead } from '@/lib/client/admin-head'

export const Route = createFileRoute('/admin/about')({
  head: adminPageHead('About page'),
  component: AboutPage,
})

function AboutPage() {
  return (
    <div className="h-full">
      <AboutAdmin />
    </div>
  )
}
