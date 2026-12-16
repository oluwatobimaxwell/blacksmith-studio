import { Box, Globe, Pencil } from 'lucide-react'
import { Center } from '@chakra-ui/react'
import { Badge, Button, RecordRow, Text } from '@blacksmith/ui-kit'
import type { ServiceTuning } from '../utils/environment-overrides-draft'
import { serviceSummary } from '../utils/service-summary'
import type { WebServiceToggle } from '../utils/web-service-toggles'

interface Props {
  name: string
  row: ServiceTuning | undefined
  web: WebServiceToggle | undefined
  onEdit: () => void
}

/** One service: whether the web reaches it, how many run and its limits, in a line, and the way to change them. */
export function ServiceRow({ name, row, web, onEdit }: Props) {
  return (
    <RecordRow
      start={
        <Center
          w="32px"
          h="32px"
          borderRadius="md"
          bg={web?.isOn ? 'brand.soft' : 'surface.subtle'}
          color={web?.isOn ? 'brand.text' : 'ink.muted'}
        >
          {web?.isOn ? <Globe size={15} aria-hidden /> : <Box size={15} aria-hidden />}
        </Center>
      }
      title={
        <Text as="span" fontFamily="mono" fontSize="13px">
          {name}
        </Text>
      }
      titleAfter={
        web?.isGone && (
          <Badge intent="warning" size="sm">
            Not in the file
          </Badge>
        )
      }
      subtitle={serviceSummary(web, row)}
      end={
        <Button size="sm" variant="subtle" leftIcon={<Pencil size={13} aria-hidden />} onClick={onEdit}>
          Edit
        </Button>
      }
      hasNestedControls
      hideChevron
      onClick={onEdit}
    />
  )
}
