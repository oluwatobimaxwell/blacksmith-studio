'use client'

import { Box, HStack, SimpleGrid } from '@chakra-ui/react'
import { Flex, Text } from '@ui-kit/atoms'
import { MAKER } from '@/data/why/maker'
import { FOOTER_GROUPS } from '@/lib/nav'
import { SITE_URL } from '@/lib/site-meta'
import { FooterBrand } from './footer-brand'
import { FooterColumn } from './footer-column'
import { FooterWordmark } from './footer-wordmark'

/** The foot of every page: the brand and the way in, four columns of links, who makes it and who runs it, and the name set large. */
export function SiteFooter() {
  return (
    <Box
      as="footer"
      pt={{ base: 'xxl', md: 'xxxl' }}
      borderTopWidth="1px"
      borderColor="border.subtle"
      overflow="hidden"
    >
      <FooterBrand />
      <SimpleGrid columns={{ base: 2, md: 4 }} spacingX="lg" spacingY="xl" mt={{ base: 'xxl', md: 'xxxl' }}>
        {FOOTER_GROUPS.map((group) => (
          <FooterColumn key={group.title} group={group} />
        ))}
      </SimpleGrid>
      <Flex
        direction={{ base: 'column', md: 'row' }}
        justify="space-between"
        gap="sm"
        mt={{ base: 'xxl', md: 'xxxl' }}
        pt="lg"
        borderTopWidth="1px"
        borderColor="border.subtle"
        fontSize="12.5px"
        color="ink.faint"
      >
        <Text fontSize="inherit" color="inherit">
          © {new Date().getFullYear()} Blacksmith Experience · {new URL(SITE_URL).host}
        </Text>
        <HStack spacing="xs">
          <Text fontSize="inherit" color="inherit">
            Made by
          </Text>
          <Box
            as="a"
            href={MAKER.profileUrl}
            target="_blank"
            rel="noreferrer"
            color="ink.muted"
            _hover={{ color: 'ink' }}
          >
            {MAKER.name}
          </Box>
        </HStack>
      </Flex>
      <FooterWordmark />
    </Box>
  )
}
