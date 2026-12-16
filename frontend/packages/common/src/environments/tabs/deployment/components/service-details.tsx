import { ExternalLink } from 'lucide-react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import type { RuntimeContainer } from '@blacksmith/api'
import { Link, LiveDot, Text } from '@blacksmith/ui-kit'
import { displayAddress } from '../../../../previews/utils/display-address'
import { containerStatus, containerSummary } from '../utils/container-status'
import type { ServiceNetwork } from '../utils/service-network'
import { CopyableValue } from './copyable-value'
import { DetailRow } from '../../../components/detail-row'
import { DetailSection } from './detail-section'

interface Props {
  container: RuntimeContainer
  network: ServiceNetwork
}

/** Everything known about one running service, one fact a row so long names show whole: how it is, what it runs, and
 *  how it is reached from outside and from the services beside it. */
export function ServiceDetails({ container, network }: Props) {
  const status = containerStatus(container)
  return (
    <VStack align="stretch" spacing="lg">
      <DetailSection title="Container">
        <DetailRow label="Status">
          <HStack spacing="xs">
            <LiveDot intent={status.dot} size="sm" />
            <Text fontSize="13px" color="ink">
              {containerSummary(container)}
            </Text>
          </HStack>
        </DetailRow>
        <DetailRow label="Name">
          <CopyableValue value={container.name} />
        </DetailRow>
        <DetailRow label="Image">
          {container.image ? (
            <CopyableValue value={container.image} />
          ) : (
            <Text fontSize="13px" color="ink.faint">
              Not reported
            </Text>
          )}
        </DetailRow>
      </DetailSection>

      <DetailSection title="External" line="How it is reached from outside the server.">
        <DetailRow label="Domain">
          {network.url ? (
            <HStack spacing="xs" align="flex-start">
              <Link
                href={network.url}
                isExternal
                fontSize="13px"
                fontWeight={500}
                wordBreak="break-all"
                lineHeight="1.6"
              >
                {displayAddress(network.url)}
              </Link>
              <Box flexShrink={0} pt="5px" color="accent.text">
                <ExternalLink size={12} aria-hidden />
              </Box>
            </HStack>
          ) : (
            <Text fontSize="13px" color="ink.faint">
              None. Only web services get one.
            </Text>
          )}
        </DetailRow>
        <DetailRow label="Ports">
          {network.published.length > 0 ? (
            <VStack align="stretch" spacing="xs">
              {network.published.map((port) => (
                <CopyableValue key={port} value={port} />
              ))}
            </VStack>
          ) : (
            <Text fontSize="13px" color="ink.faint">
              None published on the server.
            </Text>
          )}
        </DetailRow>
      </DetailSection>

      <DetailSection title="Internal" line="How the project's other services reach it.">
        <DetailRow label="Address">
          {network.internal.length > 0 ? (
            <VStack align="stretch" spacing="xs">
              {network.internal.map((address) => (
                <CopyableValue key={address} value={address} />
              ))}
            </VStack>
          ) : (
            <Text fontSize="13px" color="ink.faint">
              {`By its name, ${container.service}. The server has not said which ports it listens on.`}
            </Text>
          )}
        </DetailRow>
      </DetailSection>
    </VStack>
  )
}
