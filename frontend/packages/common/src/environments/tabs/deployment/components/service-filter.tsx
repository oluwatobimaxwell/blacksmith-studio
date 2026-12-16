import { Box } from '@chakra-ui/react'
import { PillGroup, type PillGroupOption } from '@blacksmith/ui-kit'
import { serviceColor } from '../../../../log-viewer/log-colors'

interface Props {
  options: PillGroupOption<string>[]
  /** Every service, in the order that gives each its colour in the logs. */
  services: string[]
  value: string
  onChange: (service: string) => void
}

/** Which service's logs to read, each with its colour in the logs and how many lines it printed; every service by
 *  default. */
export function ServiceFilter({ options, services, value, onChange }: Props) {
  return (
    <Box overflowX="auto">
      <PillGroup<string>
        options={options.map((option) => ({
          ...option,
          icon: option.value ? (
            <Box w="8px" h="8px" borderRadius="full" bg={serviceColor(option.value, services)} />
          ) : undefined,
        }))}
        value={value}
        onChange={onChange}
        size="sm"
        ariaLabel="Which service's logs"
        flexWrap="nowrap"
      />
    </Box>
  )
}
