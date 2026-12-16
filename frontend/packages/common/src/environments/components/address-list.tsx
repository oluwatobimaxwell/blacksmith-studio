import { ExternalLink } from 'lucide-react'
import { HStack, VStack } from '@chakra-ui/react'
import type { DeploymentAddress } from '@blacksmith/api'
import { Link, Text } from '@blacksmith/ui-kit'

/** Where a deploy's web services are served, each by its service's name. */
export function AddressList({ addresses }: { addresses: DeploymentAddress[] }) {
  return (
    <VStack align="stretch" spacing="xs">
      {addresses.map((address) => (
        <HStack key={address.service} spacing="sm" minW={0}>
          <Text variant="mono" fontSize="12px" color="ink.faint" w="88px" flexShrink={0} noOfLines={1}>
            {address.service}
          </Text>
          <Link
            href={address.url}
            isExternal
            fontSize="13px"
            noOfLines={1}
            display="inline-flex"
            alignItems="center"
            gap="4px"
          >
            {address.url.replace('https://', '')}
            <ExternalLink size={12} aria-hidden />
          </Link>
        </HStack>
      ))}
    </VStack>
  )
}
