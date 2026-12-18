import { HStack } from '@chakra-ui/react'
import { Badge, Text } from '@blacksmith/ui-kit'
import type { AppVersionLine } from '../../utils'

/** One uploaded version: its number, who uploaded it, whether it runs, and when. */
export function AppVersionRow({ line, isLast }: { line: AppVersionLine; isLast: boolean }) {
  return (
    <HStack
      spacing="md"
      px="md"
      py="sm"
      fontSize="14px"
      borderBottom={isLast ? undefined : '1px solid'}
      borderColor="border.subtle"
    >
      <Text variant="mono" fontSize="13px" w="64px">
        {line.version}
      </Text>
      <Text flex={1} color="ink.subtle" fontSize="14px">
        {line.uploadedBy ? `Uploaded by ${line.uploadedBy}` : 'Uploaded'}
      </Text>
      {line.isRunning && <Badge intent="success">Running</Badge>}
      <Text variant="muted" fontSize="13px" minW="96px" textAlign="right">
        {line.uploadedAt}
      </Text>
    </HStack>
  )
}
