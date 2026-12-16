import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { IconButton, Text } from '@blacksmith/ui-kit'
import { FrameworkMark } from './framework-mark'
import type { StackChoice } from './hooks/use-stack-choice'

interface Props {
  option: StackChoice
  isSelected: boolean
  onSelect: () => void
}

/** One way to write a half of the stack, as a list row: pressed to
 *  choose it, opened to read what it is good for. */
export function StackOptionRow({ option, isSelected, onSelect }: Props) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Flex direction="column" bg={isSelected ? 'surface.subtle' : undefined} transition="background-color 0.14s ease">
      <Flex align="center" gap="xs" pr="sm">
        <Flex
          as="button"
          type="button"
          role="radio"
          aria-checked={isSelected}
          onClick={onSelect}
          flex={1}
          minW={0}
          align="center"
          gap="sm"
          px="md"
          py="sm"
          textAlign="left"
          _focusVisible={{ outline: '2px solid', outlineColor: 'accent', outlineOffset: '-2px' }}
        >
          <Flex
            boxSize="16px"
            flexShrink={0}
            align="center"
            justify="center"
            borderRadius="full"
            borderWidth="1.5px"
            borderColor={isSelected ? 'ink' : 'border'}
          >
            {isSelected && <Box boxSize="8px" borderRadius="full" bg="ink" />}
          </Flex>
          <Box display="inline-flex" flexShrink={0} color="ink.muted">
            <FrameworkMark value={option.value} size={18} />
          </Box>
          <Text as="span" fontSize="13.5px" fontWeight={isSelected ? 600 : 500} color="ink" isTruncated>
            {option.label}
          </Text>
          {option.stack && (
            <Text as="span" variant="mono" fontSize="10.5px" color="ink.faint" isTruncated>
              {option.stack}
            </Text>
          )}
        </Flex>
        {option.blurb && (
          <IconButton
            aria-label={`About ${option.label}`}
            aria-expanded={isOpen}
            icon={<ChevronDown size={14} aria-hidden style={{ transform: isOpen ? 'rotate(180deg)' : undefined }} />}
            variant="ghost"
            size="xs"
            onClick={() => setIsOpen(!isOpen)}
          />
        )}
      </Flex>
      {isOpen && option.blurb && (
        <Text fontSize="12px" color="ink.muted" lineHeight="1.5" pl="64px" pr="md" pb="sm">
          {option.blurb}
        </Text>
      )}
    </Flex>
  )
}
