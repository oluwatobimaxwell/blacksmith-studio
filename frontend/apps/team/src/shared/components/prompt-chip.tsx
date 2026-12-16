import type { LucideIcon } from 'lucide-react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'

interface Props {
  icon: LucideIcon
  label: string
  /** What picking it does, on hover. */
  hint?: string
  /** Left out where it cannot be picked: the chip shows, quiet. */
  onPick?: () => void
}

/** A slim, round chip offering one way to start, such as a prompt for the agent. */
export function PromptChip({ icon: Icon, label, hint, onPick }: Props) {
  const isPickable = Boolean(onPick)
  return (
    <Tooltip label={hint} openDelay={300} isDisabled={!hint}>
      <Flex
        as="button"
        type="button"
        disabled={!isPickable}
        onClick={onPick}
        aria-label={hint ? `${label}: ${hint}` : label}
        align="center"
        gap="xs"
        h="32px"
        px="sm"
        borderRadius="full"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="surface.paper"
        color="ink.muted"
        cursor={isPickable ? 'pointer' : 'default'}
        opacity={isPickable ? 1 : 0.6}
        transition="border-color 0.15s ease, background 0.15s ease, color 0.15s ease"
        _hover={isPickable ? { borderColor: 'border.strong', bg: 'surface.raised', color: 'ink' } : undefined}
        _active={isPickable ? { transform: 'scale(0.98)' } : undefined}
        _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '2px' }}
      >
        <Icon size={14} aria-hidden />
        <Text as="span" fontSize="12.5px" fontWeight={500} color="inherit" whiteSpace="nowrap">
          {label}
        </Text>
      </Flex>
    </Tooltip>
  )
}
