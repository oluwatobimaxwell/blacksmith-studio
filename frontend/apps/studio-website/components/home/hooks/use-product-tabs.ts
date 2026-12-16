'use client'

import { useState } from 'react'
import type { Feature } from '@/data/features/feature'

/** Which feature the hero's window shows, picked by its tab or stepped through with the arrow. */
export function useProductTabs(features: Feature[]) {
  const [index, setIndex] = useState(0)
  return {
    index,
    current: features[index],
    select: setIndex,
    next: () => setIndex((index + 1) % features.length),
  }
}
