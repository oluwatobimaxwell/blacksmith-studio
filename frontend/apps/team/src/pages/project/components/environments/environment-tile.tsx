import { ExternalLink, GitBranch } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { Badge, Flex, IconButton, Link, Text, Tooltip } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { EnvironmentNotices } from '@blacksmith/common/environments'
import { EnvironmentMark } from '@blacksmith/common/infrastructures'
import { environmentTile, environmentTone } from '../../utils'

/** One environment: its kind, name and state, what it serves and since when, what needs seeing, then the branch it
 *  follows and where it runs. Its edge takes the colour of trouble. The whole tile opens its newest deploy. */
export function EnvironmentTile({
  environment,
  infrastructuresHref,
}: {
  environment: DeployTarget
  infrastructuresHref: string
}) {
  const tile = environmentTile(environment, infrastructuresHref)
  const { status, notices } = tile.health
  const tone = environmentTone(status.dot)
  const name = environment.name
  return (
    <Flex
      as="li"
      position="relative"
      direction="column"
      gap="md"
      p="md"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={tone.edge}
      bg="surface"
      flex="1 1 0"
      minW={0}
      transition="border-color 120ms, background 120ms"
      _hover={{ borderColor: tone.hoverEdge, bg: 'surface.subtle' }}
    >
      <Flex align="center" gap="sm" minW={0}>
        <EnvironmentMark kind={environment.kind} size={28} />
        <Link
          as={RouterLink}
          to={tile.href}
          fontSize="14px"
          fontWeight={600}
          color="ink"
          noOfLines={1}
          _hover={{ textDecoration: 'none' }}
          _before={{ content: '""', position: 'absolute', inset: 0, borderRadius: 'lg' }}
        >
          {name}
        </Link>
        <Badge intent={tone.badge} flexShrink={0}>
          {status.label}
        </Badge>
        <Flex flex={1} />
        {environment.live?.url && (
          <Tooltip label="Visit" openDelay={300}>
            <IconButton
              as="a"
              href={environment.live.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${name}`}
              icon={<ExternalLink size={14} aria-hidden />}
              variant="subtle"
              size="sm"
              position="relative"
              zIndex={1}
            />
          </Tooltip>
        )}
      </Flex>
      <Flex direction="column" gap="2px" minW={0}>
        <Text
          fontSize="13.5px"
          color={tile.serving ? 'ink' : 'ink.faint'}
          noOfLines={1}
          title={tile.serving ?? undefined}
        >
          {tile.serving ?? 'Nothing deployed yet'}
        </Text>
        {tile.meta && (
          <Text fontFamily="mono" fontSize="11px" color="ink.faint">
            {tile.meta}
          </Text>
        )}
      </Flex>
      <EnvironmentNotices notices={notices} />
      <Flex align="center" gap="md" pt="sm" mt="auto" borderTopWidth="1px" borderColor="border.subtle" minW={0}>
        {environment.branch && (
          <Flex align="center" gap="6px" minW={0} color="ink.faint">
            <GitBranch size={12} aria-hidden />
            <Text as="span" fontFamily="mono" fontSize="11px" color="inherit" noOfLines={1}>
              {environment.branch}
            </Text>
          </Flex>
        )}
        {tile.servers && (
          <Text
            fontSize="11.5px"
            color={tile.servers.isShort ? 'warning' : 'ink.faint'}
            noOfLines={1}
            title={tile.servers.text}
            ml="auto"
          >
            {tile.servers.text}
          </Text>
        )}
      </Flex>
    </Flex>
  )
}
