import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/page-metadata'
import { Path } from '@/lib/paths'
import { FeaturePartSection } from '@/components/feature-page'
import { ClosingSection } from '@/components/home'
import {
  InstallSection,
  RequirementsSection,
  RunningItSection,
  SelfHostHero,
  SetupSection,
} from '@/components/self-host'
import { SELF_HOST_CHECKS_PART } from '@/data/self-host/self-host-checks'

export const metadata: Metadata = pageMetadata({
  title: 'Self-host',
  description:
    'Run Blacksmith Studio on your own server for free, with your own AI key and accounts. One command installs it, and a setup page does the rest.',
  path: Path.SelfHost,
})

export default function SelfHostPage() {
  return (
    <>
      <SelfHostHero />
      <RequirementsSection />
      <InstallSection />
      <SetupSection />
      <FeaturePartSection part={SELF_HOST_CHECKS_PART} label="Setup" />
      <RunningItSection />
      <ClosingSection />
    </>
  )
}
