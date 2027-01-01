import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import { CopyButton } from '../copy-button'

export interface ErrorDetailsProps {
  /** The error's own words. */
  message: string
  /** Where it was thrown; left out, or '', when there is none. */
  stack?: string
}

/** An error, shown to whoever has to fix it: its words in a quiet code box with a way to copy them, and where it was
 *  thrown a click away. */
export function ErrorDetails({ message, stack }: ErrorDetailsProps) {
  const [isOpen, setOpen] = useState(false)
  const Chevron = isOpen ? ChevronDown : ChevronRight
  return (
    <Box w="full" bg="surface.subtle" borderRadius="md" px="md" py="sm" textAlign="left">
      <Flex align="flex-start" gap="sm">
        <Text flex={1} minW={0} fontFamily="mono" fontSize="13px" color="ink" wordBreak="break-word">
          {message}
        </Text>
        <CopyButton value={stack || message} label="Copy the error" isQuiet />
      </Flex>
      {stack && (
        <>
          <Box
            as="button"
            type="button"
            onClick={() => setOpen((open) => !open)}
            aria-expanded={isOpen}
            display="flex"
            alignItems="center"
            gap="xs"
            mt="xs"
            fontSize="12.5px"
            color="ink.faint"
            _hover={{ color: 'ink.muted' }}
            _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '1px' }}
          >
            <Chevron size={12} aria-hidden />
            Where it was thrown
          </Box>
          {isOpen && (
            <Text
              as="pre"
              mt="xs"
              maxH="180px"
              overflow="auto"
              fontFamily="mono"
              fontSize="12px"
              color="ink.muted"
              whiteSpace="pre-wrap"
              wordBreak="break-word"
            >
              {stack}
            </Text>
          )}
        </>
      )}
    </Box>
  )
}
