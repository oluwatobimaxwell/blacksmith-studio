import { Box, VStack, type BoxProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'

export interface SidebarProps extends Omit<BoxProps, 'children'> {
  brand?: ReactNode
  footer?: ReactNode
  children: ReactNode
  width?: BoxProps['width']
}

export function Sidebar({ brand, footer, children, width = '220px', ...rest }: SidebarProps) {
  return (
    <Box
      as="aside"
      position="sticky"
      top={0}
      h="screen"
      w={width}
      bg="surface.paper"
      color="ink"
      borderRight="1px solid"
      borderColor="border.subtle"
      overflowY="auto"
      display="flex"
      flexDirection="column"
      flexShrink={0}
      {...rest}
    >
      {brand && (
        <Box px="18px" pt="18px" pb="14px">
          {brand}
        </Box>
      )}

      <VStack as="nav" align="stretch" spacing="1px" px="12px" py="18px" flex={1}>
        {children}
      </VStack>

      {footer && (
        <Box px="18px" py="14px">
          {footer}
        </Box>
      )}
    </Box>
  )
}
