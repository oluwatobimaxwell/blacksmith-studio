import { Box, type BoxProps } from '@chakra-ui/react'
import { brandAssetUrls, lockupSizeMap, type BrandLockupVariant, type BrandSize } from '../shared'

export interface BrandLockupSvgProps extends Omit<BoxProps, 'as'> {
  variant?: BrandLockupVariant
  size?: BrandSize
}

export function BrandLockupSvg({ variant = 'light', size = 'md', ...rest }: BrandLockupSvgProps) {
  return (
    <Box
      as="img"
      src={brandAssetUrls.lockup[variant]}
      alt="Blacksmith"
      w={lockupSizeMap[size]}
      h="auto"
      flexShrink={0}
      display="block"
      {...rest}
    />
  )
}
