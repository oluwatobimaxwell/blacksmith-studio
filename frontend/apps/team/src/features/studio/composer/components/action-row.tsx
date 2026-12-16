import type { LucideIcon } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: LucideIcon
  title: string
  /** What it does, or why it cannot run now. */
  hint: string
  /** Quietly at the end: the slash command that runs it. */
  command?: string
  isDisabled?: boolean
}

/** One action, as the quick actions and the `/` picker list them: its icon on a tile, what it does, and its command. */
export function ActionRow({ icon: Icon, title, hint, command, isDisabled = false }: Props) {
  return (
    <Flex align="center" gap="sm" w="full" minW={0} opacity={isDisabled ? 0.55 : 1}>
      <Flex
        align="center"
        justify="center"
        w="28px"
        h="28px"
        flexShrink={0}
        borderRadius="md"
        bg="surface.subtle"
        border="1px solid"
        borderColor="border.subtle"
        color="ink.muted"
      >
        <Icon size={14} aria-hidden />
      </Flex>
      <Flex direction="column" flex={1} minW={0}>
        <Text fontSize="13px" fontWeight={500} color="ink" lineHeight="1.35" noOfLines={1}>
          {title}
        </Text>
        <Text fontSize="11.5px" color="ink.faint" lineHeight="1.35" noOfLines={1}>
          {hint}
        </Text>
      </Flex>
      {command && (
        <Text as="span" fontSize="11px" fontFamily="mono" color="ink.faint" flexShrink={0}>
          {command}
        </Text>
      )}
    </Flex>
  )
}
