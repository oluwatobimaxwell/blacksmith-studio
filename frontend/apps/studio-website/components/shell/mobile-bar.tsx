'use client'

import { Box, HStack } from '@chakra-ui/react'
import { ColorModeToggle, Flex, IconButton, useDisclosure } from '@ui-kit/atoms'
import { Menu } from 'lucide-react'
import { MobileMenu } from './mobile-menu'
import { SiteBrand } from './site-brand'

/** On a narrow screen, in place of the sidebar and the rail: the brand, the light or dark switch, and a menu holding
 *  both. */
export function MobileBar() {
  const menu = useDisclosure()
  return (
    <Box
      as="header"
      display={{ base: 'block', lg: 'none' }}
      position="sticky"
      top={0}
      zIndex="sticky"
      bg="surface.frost"
      backdropFilter="blur(14px)"
      borderBottomWidth="1px"
      borderColor="border.subtle"
    >
      <Flex h="60px" px="lg" align="center" justify="space-between">
        <SiteBrand />
        <HStack spacing="xs">
          <ColorModeToggle size="md" />
          <IconButton
            aria-label="Menu"
            aria-expanded={menu.isOpen}
            aria-controls="site-menu"
            icon={<Menu size={18} />}
            variant="subtle"
            onClick={menu.onOpen}
          />
        </HStack>
      </Flex>
      <MobileMenu isOpen={menu.isOpen} onClose={menu.onClose} />
    </Box>
  )
}
