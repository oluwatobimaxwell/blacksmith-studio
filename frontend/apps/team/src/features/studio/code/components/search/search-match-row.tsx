import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { matchSegments } from '../../utils/match-segments'

interface Props {
  line: number
  text: string
  query: string
  matchCase: boolean
  regex: boolean
  onOpen: () => void
}

/** One matching line: its number and the line itself, what matched marked, opening the file at it. */
export function SearchMatchRow({ line, text, query, matchCase, regex, onOpen }: Props) {
  const shown = text.trimStart()
  return (
    <Flex
      as="button"
      type="button"
      onClick={onOpen}
      align="baseline"
      gap="sm"
      w="full"
      textAlign="left"
      pl="lg"
      pr="sm"
      py="3px"
      borderRadius="sm"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" minW="32px" textAlign="right" flexShrink={0}>
        {line}
      </Text>
      <Text as="span" fontFamily="mono" fontSize="12px" color="ink.muted" noOfLines={1} minW={0} whiteSpace="pre">
        {matchSegments(shown, query, { matchCase, regex }).map((segment, index) =>
          segment.isMatch ? (
            <Box
              key={index}
              as="mark"
              bg="brand.soft"
              color="ink"
              borderRadius="2px"
              px="1px"
              boxShadow="inset 0 -1px 0 var(--chakra-colors-brand)"
            >
              {segment.text}
            </Box>
          ) : (
            <span key={index}>{segment.text}</span>
          ),
        )}
      </Text>
    </Flex>
  )
}
