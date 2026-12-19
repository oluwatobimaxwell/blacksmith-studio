import { Box, HStack, VStack, type BoxProps } from '@chakra-ui/react'
import { Fragment, type ReactNode } from 'react'
import { Divider } from '../../atoms/divider'
import { Text } from '../../atoms/text'
import { useLayerStyle } from '../../hooks/use-theme-style'

export type DescriptionListDirection = 'horizontal' | 'vertical'

export interface DescriptionListItem {
  label: ReactNode
  value: ReactNode
}

export interface DescriptionListProps extends Omit<BoxProps, 'children'> {
  items: DescriptionListItem[]
  direction?: DescriptionListDirection
  divider?: boolean
  labelWidth?: BoxProps['width']
  /** `sm`: compact: a muted label in sentence case, beside or over a smaller value, closer together, and side by side
   *  without the rules between rows. */
  size?: 'md' | 'sm'
}

export function DescriptionList({
  items,
  direction = 'horizontal',
  divider = false,
  labelWidth = '140px',
  size = 'md',
  ...rest
}: DescriptionListProps) {
  const row = useLayerStyle('settingsRow')
  if (direction === 'vertical') {
    return (
      <VStack as="dl" align="stretch" spacing={size === 'sm' ? 'sm' : 'md'} sx={{ '& dt, & dd': { m: 0 } }} {...rest}>
        {items.map((item, i) => (
          <Box key={i} minW={0}>
            <Box as="dt" mb={size === 'sm' ? '2px' : '4px'}>
              {size === 'sm' ? (
                <Text as="span" fontSize="12px" color="ink.muted">
                  {item.label}
                </Text>
              ) : (
                <Text variant="eyebrow">{item.label}</Text>
              )}
            </Box>
            <Box as="dd" fontSize={size === 'sm' ? '13px' : '14px'} color="ink" lineHeight="normal" minW={0}>
              {item.value}
            </Box>
          </Box>
        ))}
      </VStack>
    )
  }

  return (
    <Box as="dl" {...rest}>
      {items.map((item, i) => (
        <Fragment key={i}>
          {divider && i > 0 && <Divider variant="subtle" />}
          <HStack
            align="baseline"
            py={size === 'sm' ? '6px' : '10px'}
            spacing="md"
            sx={{ '& dt, & dd': { m: 0 }, ...(size === 'sm' ? {} : row) }}
          >
            <Box as="dt" w={labelWidth} flexShrink={0}>
              {size === 'sm' ? (
                <Text as="span" fontSize="13px" color="ink.muted">
                  {item.label}
                </Text>
              ) : (
                <Text variant="eyebrow">{item.label}</Text>
              )}
            </Box>
            <Box as="dd" fontSize="13px" color="ink" lineHeight="normal" flex={1} minW={0}>
              {item.value}
            </Box>
          </HStack>
        </Fragment>
      ))}
    </Box>
  )
}
