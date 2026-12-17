import { HStack, VStack, type StackProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { type ProductMarkSize } from '../../atoms/product-mark'
import { Text } from '../../atoms/text'
import { useBrand } from './brand-context'
import { BrandMark } from './brand-mark'

export interface BrandLockupProps extends Omit<StackProps, 'children'> {
  size?: ProductMarkSize
  /** Under the wordmark. Left out, it is the app's product name from
   *  `BrandProvider`; `null` leaves the wordmark on its own. */
  subtitle?: ReactNode
  onDark?: boolean
}

const wordmarkSizeMap: Record<ProductMarkSize, string> = {
  sm: '12px',
  md: '13.5px',
  lg: '15px',
  xl: '36px',
}

export function BrandLockup({ size = 'md', subtitle, onDark = false, ...rest }: BrandLockupProps) {
  const { product } = useBrand()
  const caption = subtitle === undefined ? product : subtitle
  return (
    <HStack gap="sm" {...rest}>
      <BrandMark size={size} color={onDark ? 'white' : undefined} />
      <VStack align="flex-start" spacing={0} lineHeight="snug">
        <Text
          as="span"
          fontFamily="heading"
          fontSize={wordmarkSizeMap[size]}
          fontWeight={600}
          letterSpacing="-0.015em"
          color={onDark ? 'white' : 'ink'}
        >
          Blacksmith
        </Text>
        {caption && (
          <Text as="span" variant="eyebrow" mt="2px" color={onDark ? 'slate.400' : 'ink.muted'}>
            {caption}
          </Text>
        )}
      </VStack>
    </HStack>
  )
}
