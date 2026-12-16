import type { NotificationPreferenceCategoryEnum } from '@blacksmith/api'
import { Box } from '@chakra-ui/react'
import { Divider, Surface } from '@blacksmith/ui-kit'
import type { PreferenceItem } from '../utils'
import { PreferenceRow } from './preference-row'

interface PreferenceListProps {
  rows: PreferenceItem[]
  isDisabled?: boolean
  onToggle: (category: NotificationPreferenceCategoryEnum, isOn: boolean) => void
}

/** Every email someone can turn off, one row each. */
export function PreferenceList({ rows, isDisabled, onToggle }: PreferenceListProps) {
  return (
    <Surface borderRadius="lg" px="lg" py="xs">
      <Box as="ul" listStyleType="none">
        {rows.map((row, index) => (
          <Box key={row.copy.category}>
            {index > 0 && <Divider />}
            <PreferenceRow
              id={`notification-${row.copy.category}`}
              copy={row.copy}
              isOn={row.isOn}
              isDisabled={isDisabled}
              onChange={(isOn) => onToggle(row.copy.category, isOn)}
            />
          </Box>
        ))}
      </Box>
    </Surface>
  )
}
