import { ChevronRight } from 'lucide-react'
import { Box, VStack } from '@chakra-ui/react'
import { PlaceLink } from '../../../../place'
import type { Deployment } from '@blacksmith/api'
import { Badge, Flex, Text } from '@blacksmith/ui-kit'
import { DeployDot } from '../../../components/deploy-dot'
import { formatClockTime } from '../../../../utils/format-clock-time'
import { deploymentLine } from '../../../utils/deployment-line'
import { deploymentStatus } from '../../../utils/deployment-status'
import { deployStateNote } from '../../../utils/deploy-state-note'
import { deploymentTitle } from '../../../utils/deployment-title'

interface Props {
  deployment: Deployment
  href: string
  /** The deploy staging serves, marked as such. */
  isLive: boolean
  /** When it was started, at the row's end: its time of day, unless given, as a list across days gives how long ago. */
  time?: string
}

/** One deploy on the day's timeline: how it ended on the line, what it deployed, its commit, who started it and how
 *  long it took, why it failed when it did, and the time of day. It opens to its log. */
export function HistoryRow({ deployment, href, isLive, time }: Props) {
  const status = deploymentStatus(deployment)
  const failed = deployment.state === 'failed'
  const note = isLive ? null : deployStateNote(deployment)
  return (
    <Flex
      as={PlaceLink}
      to={href}
      gap="md"
      px={{ base: 'md', md: 'lg' }}
      position="relative"
      role="group"
      _hover={{ bg: 'surface.canvas' }}
      transition="background 120ms ease"
    >
      <Flex direction="column" align="center" w="10px" flexShrink={0} pt="18px">
        <DeployDot status={status} />
        <Box flex={1} w="1px" bg="border.subtle" mt="6px" />
      </Flex>
      <VStack align="stretch" spacing="2px" flex={1} minW={0} py="sm">
        <Flex align="center" gap="sm" minW={0}>
          <Text fontSize="13.5px" fontWeight={500} color="ink" noOfLines={1} title={deploymentTitle(deployment)}>
            {deploymentTitle(deployment)}
          </Text>
          {isLive && <Badge intent="success">Live</Badge>}
          {note && (
            <Text as="span" fontSize="12px" color={note.color} flexShrink={0}>
              {note.label}
            </Text>
          )}
        </Flex>
        <Text fontFamily="mono" fontSize="11.5px" color="ink.faint" noOfLines={1}>
          {deploymentLine(deployment, false)}
        </Text>
        {failed && deployment.error && (
          <Text fontSize="12px" color="danger" noOfLines={1} title={deployment.error}>
            {deployment.error}
          </Text>
        )}
      </VStack>
      <Flex align="center" gap="xs" flexShrink={0} color="ink.faint">
        <Text as="span" fontFamily="mono" fontSize="11.5px" color="inherit">
          {time ?? formatClockTime(deployment.created_at)}
        </Text>
        <Box opacity={0} _groupHover={{ opacity: 1 }} transition="opacity 120ms ease">
          <ChevronRight size={14} aria-hidden />
        </Box>
      </Flex>
    </Flex>
  )
}
