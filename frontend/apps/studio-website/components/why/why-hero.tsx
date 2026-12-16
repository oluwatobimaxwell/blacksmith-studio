'use client'

import { Gem } from 'lucide-react'
import { PageIntro } from '@/components/shared'
import { Wallpaper } from '@/lib/backdrops'
import { BenefitGlanceGrid } from './benefit-glance-grid'

export function WhyHero() {
  return (
    <PageIntro
      title="More shipped, with less friction."
      lede="Blacksmith Studio puts an AI agent inside your team's own work, runs it on DeepSeek, and keeps a person in charge of every merge. Here is what that gets a small team."
      eyebrow={{ icon: Gem, text: 'Why Blacksmith Studio' }}
      wallpaper={Wallpaper.Moss}
    >
      <BenefitGlanceGrid />
    </PageIntro>
  )
}
