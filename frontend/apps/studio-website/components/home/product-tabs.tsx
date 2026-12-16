'use client'

import { Box } from '@chakra-ui/react'
import { MediaWindow, WallpaperFrame } from '@/components/shared'
import { HERO_FEATURES } from '@/data/features/features'
import { useProductTabs } from './hooks/use-product-tabs'
import { ProductTabBar } from './product-tab-bar'

/** The product in a window on a wallpaper, switched between its parts by the tabs floating above it. */
export function ProductTabs() {
  const tabs = useProductTabs(HERO_FEATURES)
  const { current } = tabs
  if (!current) return null
  return (
    <WallpaperFrame wallpaper={current.picture.wallpaper} pt={{ base: 'md', md: '22px' }} mx={{ base: 0, xl: '-60px' }}>
      <ProductTabBar features={HERO_FEATURES} index={tabs.index} onSelect={tabs.select} onNext={tabs.next} />
      <Box
        id="product-window"
        role="tabpanel"
        aria-labelledby={`product-tab-${current.section}`}
        mt={{ base: 'md', md: '22px' }}
        mx={{ base: 'md', md: '44px' }}
      >
        <MediaWindow
          media={current.picture.media}
          title={current.label}
          sx={{ aspectRatio: '16 / 10' }}
          borderBottomRadius={0}
        />
      </Box>
    </WallpaperFrame>
  )
}
