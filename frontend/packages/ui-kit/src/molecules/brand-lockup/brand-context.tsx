import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from 'react'
import { type ProductMarkProps } from '../../atoms/product-mark'
import { StudioMark } from '../../atoms/studio-mark'

/**
 * Which Blacksmith product this app is. The kit and the shared
 * packages draw the name — the lockup's logo and subtitle, the sign-in heading,
 * the footer — so each app says it once, at its root, instead of every
 * shared screen growing a prop for it. An app that says nothing is
 * Blacksmith Studio.
 */
export interface Brand {
  /** The word after "Blacksmith": "Studio". */
  product: string
  /** The whole name, "Blacksmith <product>". */
  name: string
  /** The product's logo. */
  mark: ComponentType<ProductMarkProps>
}

const DEFAULT_PRODUCT = 'Studio'

const toBrand = (product: string, mark: Brand['mark']): Brand => ({
  product,
  mark,
  name: `Blacksmith ${product}`,
})

const BrandContext = createContext<Brand>(toBrand(DEFAULT_PRODUCT, StudioMark))

export interface BrandProviderProps {
  product: string
  /** Left out, it is Studio's. */
  mark?: Brand['mark']
  children: ReactNode
}

export function BrandProvider({ product, mark = StudioMark, children }: BrandProviderProps) {
  const brand = useMemo(() => toBrand(product, mark), [product, mark])
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>
}

export function useBrand(): Brand {
  return useContext(BrandContext)
}
