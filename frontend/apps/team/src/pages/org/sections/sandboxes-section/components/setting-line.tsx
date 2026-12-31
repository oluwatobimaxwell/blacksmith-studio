import { HStack } from '@chakra-ui/react'
import { CopyButton, Text } from '@blacksmith/ui-kit'

interface Props {
  name: string
  /** What it decides, in a few words: "Most per workspace". */
  meaning: string
  /** What it is now, when known, for the line copied. */
  value?: number
}

/** One server setting as a row: its name, what it decides, and copying it as an env line on hover. */
export function SettingLine({ name, meaning, value }: Props) {
  return (
    <HStack role="group" spacing="md" py="sm" align="center">
      <Text variant="mono" fontSize="13px" color="ink" flex={1} minW={0} noOfLines={1}>
        {name}
      </Text>
      <Text fontSize="14px" color="ink.muted" whiteSpace="nowrap">
        {meaning}
      </Text>
      <CopyButton value={`${name}=${value ?? ''}`} label={`Copy ${name}`} isQuiet />
    </HStack>
  )
}
