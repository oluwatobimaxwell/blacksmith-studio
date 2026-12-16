import { Box, Flex } from '@chakra-ui/react'
import { Switch, Text } from '@blacksmith/ui-kit'
import type { CategoryCopy } from '../utils'

interface PreferenceRowProps {
  id: string
  copy: CategoryCopy
  isOn: boolean
  isDisabled?: boolean
  onChange: (isOn: boolean) => void
}

/** One kind of email: what it is on the left, its switch on the right. */
export function PreferenceRow({ id, copy, isOn, isDisabled, onChange }: PreferenceRowProps) {
  return (
    <Flex as="li" align="center" justify="space-between" gap="lg" py="md">
      <Box minW={0}>
        <Text as="label" {...{ htmlFor: id }} fontSize="14px" fontWeight={600} color="ink" cursor="pointer">
          {copy.label}
        </Text>
        <Text fontSize="13px" color="ink.muted" mt="xs">
          {copy.description}
        </Text>
      </Box>
      <Switch
        id={id}
        isChecked={isOn}
        isDisabled={isDisabled}
        onChange={(event) => onChange(event.target.checked)}
        flexShrink={0}
      />
    </Flex>
  )
}
