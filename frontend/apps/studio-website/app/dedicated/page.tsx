import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/page-metadata'
import { Path } from '@/lib/paths'
import { DedicatedPageView } from '@/components/dedicated/dedicated-page-view'

export const metadata: Metadata = pageMetadata({
  title: 'Dedicated setup',
  description:
    'Blacksmith Studio set up for you on a server just for your team, one you own or one of ours, for a monthly fee.',
  path: Path.Dedicated,
})

export default function DedicatedPage() {
  return <DedicatedPageView />
}
