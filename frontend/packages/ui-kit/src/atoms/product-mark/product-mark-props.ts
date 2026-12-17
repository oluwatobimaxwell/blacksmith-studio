import type { BoxProps } from '@chakra-ui/react'

export type ProductMarkSize = 'sm' | 'md' | 'lg' | 'xl'
export type ProductMarkVariant = 'solid' | 'gradient' | 'mono'

/** What every product's logo takes, so the brand can hand any of them to the kit. */
export interface ProductMarkProps extends Omit<BoxProps, 'as'> {
  size?: ProductMarkSize
  variant?: ProductMarkVariant
}

/** How large a product's mark stands at each size. */
export const PRODUCT_MARK_SIZES: Record<ProductMarkSize, string> = {
  sm: '24px',
  md: '36px',
  lg: '48px',
  xl: '96px',
}
