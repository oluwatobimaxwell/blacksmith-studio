import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/page-metadata'
import { Path } from '@/lib/paths'
import { FeaturePartSection } from '@/components/feature-page'
import { ClosingSection } from '@/components/home'
import { ContextSection, FrictionSection, MakerSection, ModelSection, WhyHero } from '@/components/why'
import { SERVERS_PART, SHIPS_PART } from '@/data/why/why-parts'

export const metadata: Metadata = pageMetadata({
  title: 'Why Studio',
  description:
    'Your team ships more with an AI agent on every ticket, without the friction of everyone prompting alone, on DeepSeek at a price small teams can pay, with your code on your own servers.',
  path: Path.Why,
})

export default function WhyPage() {
  return (
    <>
      <WhyHero />
      <MakerSection />
      <ContextSection />
      <FeaturePartSection part={SHIPS_PART} label="Ticket" />
      <FrictionSection />
      <ModelSection />
      <FeaturePartSection part={SERVERS_PART} label="Deploys" />
      <ClosingSection />
    </>
  )
}
