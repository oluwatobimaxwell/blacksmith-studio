import { useContext, useEffect, useId, useLayoutEffect } from 'react'
import type { BannerProps } from './banner'
import { BannerStackContext } from './banner-stack-context'

/** Whether this banner belongs to a stack, and so draws nothing itself. Inside one it hands over what it would show
 *  each time it renders, and takes it back when it goes. */
export function useStackedBanner(props: BannerProps): boolean {
  const register = useContext(BannerStackContext)
  const id = useId()
  useLayoutEffect(() => {
    register?.(id, props)
  })
  useEffect(() => () => register?.(id, null), [register, id])
  return register !== null
}
