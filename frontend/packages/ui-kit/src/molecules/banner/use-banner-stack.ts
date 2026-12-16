import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDisclosure } from '@chakra-ui/react'
import type { BannerProps } from './banner'
import type { RegisterBanner } from './banner-stack-context'
import { bannerUrgency } from './banner-variants'

export interface StackedBanner {
  id: string
  props: BannerProps
}

/** The banners showing in a stack, in the order they arrived, the most pressing of them, and its drawer. */
export function useBannerStack() {
  const [banners, setBanners] = useState<StackedBanner[]>([])
  const drawer = useDisclosure()

  const register = useCallback<RegisterBanner>((id, props) => {
    setBanners((current) => {
      const at = current.findIndex((banner) => banner.id === id)
      if (!props) return at === -1 ? current : current.filter((banner) => banner.id !== id)
      if (at === -1) return [...current, { id, props }]
      return current.map((banner, i) => (i === at ? { id, props } : banner))
    })
  }, [])

  const byUrgency = useMemo(
    () => [...banners].sort((a, b) => bannerUrgency(a.props.variant) - bannerUrgency(b.props.variant)),
    [banners],
  )

  const { onClose } = drawer
  useEffect(() => {
    if (banners.length === 0) onClose()
  }, [banners.length, onClose])

  return { register, banners, byUrgency, drawer }
}
