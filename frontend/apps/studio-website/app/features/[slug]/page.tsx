import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { FeaturePageView } from '@/components/feature-page'
import { FEATURE_PAGES, featurePageBySlug } from '@/data/features/pages'
import { featureBySection } from '@/data/features/features'
import { pageMetadata } from '@/lib/page-metadata'
import { featurePagePath } from '@/lib/paths'

interface Props {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return FEATURE_PAGES.map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = featurePageBySlug((await params).slug)
  const feature = page && featureBySection(page.section)
  return feature
    ? pageMetadata({ title: feature.label, description: page.description, path: featurePagePath(page.slug) })
    : {}
}

export default async function FeaturePageRoute({ params }: Props) {
  const page = featurePageBySlug((await params).slug)
  if (!page) notFound()
  return <FeaturePageView page={page} />
}
