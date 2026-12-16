'use client'

import { Server } from 'lucide-react'
import { HubDiagramFrame, PageIntro } from '@/components/shared'
import { Wallpaper } from '@/lib/backdrops'

export function SelfHostHero() {
  return (
    <PageIntro
      title="Run it on your own server."
      lede="One command installs Blacksmith Studio on your own machine or a cloud server of yours, and a setup page in your browser does the rest. It is free, and your code never leaves it."
      eyebrow={{ icon: Server, text: 'Self-hosted · Free at launch' }}
      wallpaper={Wallpaper.Ocean}
    >
      <HubDiagramFrame mx={{ base: 0, xl: '-60px' }} />
    </PageIntro>
  )
}
