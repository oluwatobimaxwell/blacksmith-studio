import { createContext } from 'react'
import type { BannerProps } from './banner'

/** Hands a banner's props to the stack it sits in, or `null` once it is gone. Never changes, so a banner reading it
 *  is not drawn again each time the stack updates. */
export type RegisterBanner = (id: string, props: BannerProps | null) => void

/** Set inside a `BannerStack`'s slot; `null` everywhere else, including the stack's own summary and drawer. */
export const BannerStackContext = createContext<RegisterBanner | null>(null)
