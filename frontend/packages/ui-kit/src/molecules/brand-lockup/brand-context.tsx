import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from 'react'
import { LogoMark, type LogoMarkProps } from '../../atoms/logo-mark'

/**
 * Which Blacksmith product this app is. The kit and the shared
 * packages draw the name — the lockup's logo and subtitle, the sign-in heading,
 * the footer — so each app says it once, at its root, instead of every
 * shared screen growing a prop for it. An app that says nothing is
 * Blacksmith Experience, which is what every screen said before.
 */
export interface Brand {
  /** The word after "Blacksmith": "Experience", "Studio". */
  product: string
  /** The whole name, "Blacksmith <product>". */
  name: string
  /** The product's logo. */
  mark: ComponentType<LogoMarkProps>
}

const DEFAULT_PRODUCT = 'Experience'

const toBrand = (product: string, mark: Brand['mark']): Brand => ({
  product,
  mark,
  name: `Blacksmith ${product}`,
})

const BrandContext = createContext<Brand>(toBrand(DEFAULT_PRODUCT, LogoMark))

export interface BrandProviderProps {
  product: string
  /** Left out, it is Blacksmith's own. */
  mark?: Brand['mark']
  children: ReactNode
}

export function BrandProvider({ product, mark = LogoMark, children }: BrandProviderProps) {
  const brand = useMemo(() => toBrand(product, mark), [product, mark])
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>
}

export function useBrand(): Brand {
  return useContext(BrandContext)
}
