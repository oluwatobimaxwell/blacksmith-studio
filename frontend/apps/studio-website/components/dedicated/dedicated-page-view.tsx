'use client'

import { Building2 } from 'lucide-react'
import { FeaturePartSection } from '@/components/feature-page'
import { PageIntro } from '@/components/shared'
import { DEDICATED_PAGE_PARTS } from '@/data/dedicated/dedicated-page'
import { Wallpaper } from '@/lib/backdrops'
import { DedicatedForm } from './dedicated-form'

/** The dedicated setup: what it is, and asking us for one. */
export function DedicatedPageView() {
  return (
    <>
      <PageIntro
        title="We set it up for you."
        lede="Blacksmith Studio on a server just for your team, one you own or one of ours. We set it up, and you pay us monthly."
        eyebrow={{ icon: Building2, text: 'Ways to run it · Dedicated' }}
        wallpaper={Wallpaper.Ember}
        hasActions={false}
      >
        <DedicatedForm />
      </PageIntro>
      {DEDICATED_PAGE_PARTS.map((part) => (
        <FeaturePartSection key={part.id} part={part} label="Dedicated" />
      ))}
    </>
  )
}
