import { Lightbulb } from 'lucide-react'
import { Divider, Flex, Pill, Surface, Text } from '@blacksmith/ui-kit'
import { Kbd } from '../../kbd'

interface PaletteTipsProps {
  /** Verbs are project-scoped, so there is nothing to offer without one. */
  hasProject: boolean
  onTry: (query: string) => void
}

/**
 * A card of its own, under the input rather than inside it.
 *
 * The panel above is the thing you are using; this is the thing that
 * teaches you to use it, and separating them means the teaching can
 * disappear the moment you type without the panel changing shape
 * around your cursor.
 *
 * Every chip is clickable. A tip you have to retype is a tip most
 * people read once and never act on.
 */
export function PaletteTips({ hasProject, onTry }: PaletteTipsProps) {
  return (
    <Surface borderRadius="xl" px="lg" py="md">
      <Flex align="center" gap="xs" color="ink.faint" mb="sm">
        <Lightbulb size={12} strokeWidth={2} aria-hidden />
        <Text variant="eyebrow" fontSize="10px" color="ink.faint">
          Search tips
        </Text>
      </Flex>

      <Flex align="center" gap="xs" wrap="wrap">
        <Text as="span" fontSize="12.5px" color="ink.muted">
          Open this faster with
        </Text>
        <Kbd>⌘</Kbd>
        <Text as="span" fontSize="12.5px" color="ink.faint">
          +
        </Text>
        <Kbd>K</Kbd>
      </Flex>

      <Divider my="sm" borderColor="border.subtle" />

      {/* A sentence with chips in it, so `Flex` and not `Wrap` — the
          latter is a list, and these are not list items. */}
      <Flex align="center" wrap="wrap" gap="xs">
        <Text as="span" fontSize="12.5px" color="ink.muted">
          Try
        </Text>
        {hasProject && (
          <>
            <Pill onClick={() => onTry('goto ')}>
              <Operator>goto</Operator>
            </Pill>
            <Text as="span" fontSize="12.5px" color="ink.muted">
              for any page,
            </Text>
            <Pill onClick={() => onTry('new ')}>
              <Operator>new</Operator>
            </Pill>
            <Text as="span" fontSize="12.5px" color="ink.muted">
              to start a note, doc or channel, or
            </Text>
          </>
        )}
        <Pill onClick={() => onTry('in:docs ')}>
          <Operator>in:docs</Operator>
        </Pill>
        <Text as="span" fontSize="12.5px" color="ink.muted">
          and
        </Text>
        <Pill onClick={() => onTry('since:7d ')}>
          <Operator>since:7d</Operator>
        </Pill>
        <Text as="span" fontSize="12.5px" color="ink.muted">
          to narrow a search.
        </Text>
      </Flex>
    </Surface>
  )
}

function Operator({ children }: { children: string }) {
  return (
    <Text as="span" fontFamily="mono" fontSize="11.5px">
      {children}
    </Text>
  )
}
