import { ExternalLink, GitBranch } from 'lucide-react'
import { Grid } from '@chakra-ui/react'
import { Badge, Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import { environmentTone, type FeatureEnvironmentRow as Row } from '../../utils'

/** One branch's feature environment: the branch, how it stands, when it was last deployed, and the way to visit it. */
export function FeatureEnvironmentRow({ row }: { row: Row }) {
  return (
    <Grid
      as="li"
      templateColumns="minmax(0, 1fr) auto auto 32px"
      alignItems="center"
      columnGap="md"
      py="sm"
      borderTopWidth="1px"
      borderColor="border.subtle"
      _first={{ borderTopWidth: 0 }}
    >
      <Flex align="center" gap="sm" minW={0} color="ink.faint">
        <GitBranch size={13} aria-hidden />
        <Text as="span" fontFamily="mono" fontSize="12px" color="ink" noOfLines={1} title={row.branch}>
          {row.branch}
        </Text>
      </Flex>
      <Badge intent={environmentTone(row.status.dot).badge}>{row.status.label}</Badge>
      <Text as="span" fontSize="12px" color="ink.muted" whiteSpace="nowrap">
        {row.when}
      </Text>
      {row.url ? (
        <Tooltip label="Visit" openDelay={300}>
          <IconButton
            as="a"
            href={row.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Visit ${row.branch}`}
            icon={<ExternalLink size={14} aria-hidden />}
            variant="subtle"
            size="sm"
          />
        </Tooltip>
      ) : (
        <span />
      )}
    </Grid>
  )
}
