import { SimpleGrid } from '@chakra-ui/react'
import { Badge, OptionCard } from '@blacksmith/ui-kit'
import type { CatalogueEntry } from '@blacksmith/api'
import { ConnectorLogo } from '@/features/connectors'
import { catalogueBadge, CUSTOM_SERVER_BADGE } from '../utils'
import { byPage } from '@/shared/utils'

interface Props {
  entries: CatalogueEntry[]
  onPick: (entry: CatalogueEntry) => void
  onPickCustom: () => void
  columns?: 2 | 3
}

/** Services to connect, each with its logo and how it signs in, those still to come dimmed; then a server of your own. */
export function ServiceGrid({ entries, onPick, onPickCustom, columns = 3 }: Props) {
  return (
    <SimpleGrid
      spacing="md"
      sx={byPage({
        base: { gridTemplateColumns: 'repeat(1, minmax(0, 1fr))' },
        sm: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
        md: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` },
      })}
    >
      {entries.map((entry) => {
        const badge = catalogueBadge(entry)
        return (
          <OptionCard
            key={entry.key}
            p="md"
            iconVariant="plain"
            icon={<ConnectorLogo catalogueKey={entry.key} size="sm" />}
            title={entry.name}
            description={entry.description}
            badge={<Badge intent={badge.intent}>{badge.label}</Badge>}
            isDisabled={!entry.available}
            onClick={() => onPick(entry)}
          />
        )
      })}
      <OptionCard
        p="md"
        iconVariant="plain"
        icon={<ConnectorLogo size="sm" />}
        title="Custom MCP server"
        description="Any remote MCP server, by its address."
        badge={<Badge intent={CUSTOM_SERVER_BADGE.intent}>{CUSTOM_SERVER_BADGE.label}</Badge>}
        onClick={onPickCustom}
      />
    </SimpleGrid>
  )
}
