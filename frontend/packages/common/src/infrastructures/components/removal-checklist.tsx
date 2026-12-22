import pluralize from 'pluralize'
import type { UseFormRegister } from 'react-hook-form'
import { Box, HStack } from '@chakra-ui/react'
import { CheckboxField, RecordFrame, Text } from '@blacksmith/ui-kit'

interface Props {
  items: readonly string[]
  ticked: readonly boolean[]
  register: UseFormRegister<{ ticked: boolean[] }>
}

/** Each of what removing something takes with it, a row to tick, ticked ones tinted, and how many are ticked so far. */
export function RemovalChecklist({ items, ticked, register }: Props) {
  const done = items.filter((_, index) => ticked[index]).length
  return (
    <Box>
      <HStack justify="space-between" mb="xs">
        <Text fontSize="13px" fontWeight={500} color="ink.muted">
          Goes with it
        </Text>
        <Text fontSize="12px" color={done === items.length ? 'danger' : 'ink.faint'}>
          {done} of {pluralize('item', items.length, true)} ticked
        </Text>
      </HStack>
      <RecordFrame borderColor="danger.line">
        {items.map((item, index) => (
          <Box
            key={item}
            px="md"
            py="sm"
            bg={ticked[index] ? 'danger.soft' : 'transparent'}
            transition="background 120ms ease"
          >
            <CheckboxField label={item} {...register(`ticked.${index}`)} />
          </Box>
        ))}
      </RecordFrame>
    </Box>
  )
}
