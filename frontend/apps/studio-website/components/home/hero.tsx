'use client'

import { PageIntro } from '@/components/shared'
import { ProductTabs } from './product-tabs'

export function Hero() {
  return (
    <PageIntro
      title="A new kind of software studio."
      lede="Everyone on your team works with an AI agent that builds, tests and opens the pull request. You plan the sprint and approve every merge."
    >
      <ProductTabs />
    </PageIntro>
  )
}
