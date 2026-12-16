import { Box, HStack } from '@chakra-ui/react'
import { CalendarRange, CircleDot } from 'lucide-react'
import { Controller } from 'react-hook-form'
import { DocumentProperties, DocumentProperty } from '@blacksmith/common/document-editor'
import { DateField, Text } from '@blacksmith/ui-kit'
import { SprintStatusBadge } from '@/shared/components/sprint-status-badge'
import type { SprintDocument } from '../hooks/use-sprint-document'
import { END_DATE_RULES } from '../utils/sprint-field-rules'

/** The sprint's facts under its name: when it runs, and where it stands. */
export function SprintProperties({ sprint }: { sprint: SprintDocument }) {
  const { control } = sprint.form
  return (
    <DocumentProperties>
      <DocumentProperty icon={<CalendarRange size={14} />} label="Dates">
        <HStack spacing="sm" align="flex-start" wrap="wrap">
          <Controller
            control={control}
            name="startDate"
            render={({ field }) => (
              <Box role="group" aria-label="Starts" w="168px">
                <DateField
                  presets={[]}
                  size="sm"
                  isDisabled={!sprint.editable}
                  value={field.value}
                  onChange={field.onChange}
                />
              </Box>
            )}
          />
          <Text color="ink.faint" pt="xs" aria-hidden>
            →
          </Text>
          <Controller
            control={control}
            name="endDate"
            rules={END_DATE_RULES}
            render={({ field, fieldState }) => (
              <Box role="group" aria-label="Ends" w="168px">
                <DateField
                  presets={[]}
                  size="sm"
                  isDisabled={!sprint.editable}
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              </Box>
            )}
          />
        </HStack>
      </DocumentProperty>
      <DocumentProperty icon={<CircleDot size={14} />} label="Status">
        <SprintStatusBadge status={sprint.status} />
      </DocumentProperty>
    </DocumentProperties>
  )
}
