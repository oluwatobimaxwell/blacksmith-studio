import { HStack } from '@chakra-ui/react'
import { Badge, RowItem, Switch } from '@blacksmith/ui-kit'
import type { ConnectorTool } from '@blacksmith/api'

interface Props {
  tool: ConnectorTool
  onChange: (on: boolean) => void
}

/** One of a connector's tools: what it does, whether the server says it only reads, and whether the agent may call it. */
export function ConnectorToolRow({ tool, onChange }: Props) {
  return (
    <RowItem
      py="sm"
      title={tool.name}
      subtitle={tool.description}
      end={
        <HStack spacing="sm">
          {tool.read_only && <Badge intent="neutral">Read-only</Badge>}
          <Switch
            size="sm"
            isChecked={tool.setting === 'on'}
            onChange={(event) => onChange(event.target.checked)}
            aria-label={`Let agents call ${tool.name}`}
          />
        </HStack>
      }
    />
  )
}
