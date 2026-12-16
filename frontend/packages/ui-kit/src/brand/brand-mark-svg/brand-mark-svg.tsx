import { Box, type BoxProps } from '@chakra-ui/react'
import { brandAssetUrls, markSizeMap, type BrandMarkVariant, type BrandSize } from '../shared'

export interface BrandMarkSvgProps extends Omit<BoxProps, 'as'> {
  variant?: BrandMarkVariant
  size?: BrandSize
}

export function BrandMarkSvg({ variant = 'solid', size = 'md', ...rest }: BrandMarkSvgProps) {
  return (
    <Box
      as="img"
      src={brandAssetUrls.mark[variant]}
      alt="Blacksmith"
      boxSize={markSizeMap[size]}
      flexShrink={0}
      display="block"
      {...rest}
    />
  )
}
