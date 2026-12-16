import type { ReactNode } from 'react'
import { Banner } from './banner'
import { BannerStackContext } from './banner-stack-context'
import { BannerStackDrawer } from './banner-stack-drawer'
import { BannerStackSummary } from './banner-stack-summary'
import { useBannerStack } from './use-banner-stack'

/**
 * A slot of top-of-page banners that never piles them up. Each banner inside still decides for itself whether to
 * show; the stack only draws them. One shows as itself. Two or more fold into one summary strip, with the way to
 * open a drawer that lists each in full, the most pressing first.
 *
 * The banners render inside a context that tells them to hand over their props rather than draw, and the stack
 * draws outside it, so the banners it shows are never handed back to it.
 */
export function BannerStack({ children }: { children: ReactNode }) {
  const stack = useBannerStack()
  const [only] = stack.banners
  return (
    <>
      <BannerStackContext.Provider value={stack.register}>{children}</BannerStackContext.Provider>
      <BannerStackContext.Provider value={null}>
        {stack.banners.length === 1 && only && <Banner {...only.props} />}
        {stack.banners.length > 1 && <BannerStackSummary banners={stack.byUrgency} onOpen={stack.drawer.onOpen} />}
        <BannerStackDrawer banners={stack.byUrgency} isOpen={stack.drawer.isOpen} onClose={stack.drawer.onClose} />
      </BannerStackContext.Provider>
    </>
  )
}
