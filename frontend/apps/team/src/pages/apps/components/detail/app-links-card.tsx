import { VStack } from '@chakra-ui/react'
import { Link, Surface, Text } from '@blacksmith/ui-kit'
import type { AppLinkEntry } from '../../utils'

/** Where to read more about the app, on its maker's site. */
export function AppLinksCard({ links }: { links: readonly AppLinkEntry[] }) {
  return (
    <Surface tone="paper" size="xs" p="lg" borderRadius="lg">
      <VStack align="stretch" spacing="sm" fontSize="13.5px">
        <Text variant="eyebrow">Links</Text>
        {links.map((link) => (
          <Link key={link.label} href={link.url} isExternal>
            {link.label}
          </Link>
        ))}
      </VStack>
    </Surface>
  )
}
