import { useEffect, useRef } from 'react'
import { Box, HStack } from '@chakra-ui/react'
import { Search, X } from 'lucide-react'
import { Flex, IconButton } from '@blacksmith/ui-kit'
import { stripChips, withChips } from '../utils'
import { PaletteFilterChip } from './palette-filter-chip'
import type { PaletteController } from '../hooks'

interface PaletteInputProps {
  controller: PaletteController
  isOpen: boolean
}

/**
 * The one row that is always the same height, whatever the panel
 * below it is doing. Chips sit inline in front of the caret so a
 * filter reads as part of the sentence you are writing rather than as
 * a control you set somewhere else.
 *
 * The project's name is in the placeholder rather than in a scope
 * control beside it. Search reaches the project you have open and
 * nothing else, so a picker would have been a control with one real
 * option — and naming the fence costs no chrome at all.
 */
export function PaletteInput({ controller, isOpen }: PaletteInputProps) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isOpen) return
    // A frame after the modal's own focus pass, or Chakra's focus lock
    // takes it back and the first keystroke goes nowhere.
    const id = requestAnimationFrame(() => ref.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [isOpen])

  const visibleValue = stripChips(controller.input, controller.chips)

  return (
    <Flex
      align="center"
      gap="sm"
      px="md"
      h="60px"
      flexShrink={0}
      position="relative"
      zIndex={1}
      borderBottom="1px solid"
      borderColor="border.subtle"
    >
      <Flex color="ink.faint" flexShrink={0} pl="xs">
        <Search size={17} strokeWidth={2.1} aria-hidden />
      </Flex>

      <HStack spacing="xs" flex={1} minW={0} overflow="hidden">
        {controller.chips.map((chip) => (
          <PaletteFilterChip key={chip.raw} chip={chip} onRemove={() => controller.onRemoveChip(chip)} />
        ))}
        <Box
          as="input"
          ref={ref}
          type="text"
          value={visibleValue}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            controller.setInput(withChips(event.target.value, controller.chips))
          }
          onKeyDown={controller.onInputKeyDown}
          placeholder={controller.projectName ? `Search ${controller.projectName}…` : 'Search this project…'}
          aria-label="Search everything"
          autoComplete="off"
          spellCheck={false}
          flex={1}
          minW="120px"
          h="40px"
          bg="transparent"
          border="none"
          outline="none"
          color="ink"
          fontSize="16px"
          letterSpacing="snug"
          _placeholder={{ color: 'ink.faint' }}
        />
      </HStack>

      {controller.input && (
        <IconButton
          aria-label="Clear search"
          icon={<X size={14} aria-hidden />}
          variant="ghost"
          size="xs"
          color="ink.faint"
          onClick={() => controller.setInput('')}
        />
      )}
    </Flex>
  )
}
