import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { CodebaseFileMatches } from '@blacksmith/api'
import { FileIcon } from '@blacksmith/common/codebase-explorer'
import { Flex, Text } from '@blacksmith/ui-kit'
import { splitPath } from '../../../utils/split-path'
import { SearchMatchRow } from './search-match-row'

interface Props {
  file: CodebaseFileMatches
  query: string
  matchCase: boolean
  regex: boolean
  onOpen: (path: string, line?: number) => void
}

/** One file's matches: its name with its folder muted and how many lines matched, folding away, then each line. */
export function SearchFileGroup({ file, query, matchCase, regex, onOpen }: Props) {
  const [isOpen, setOpen] = useState(true)
  const { name, folder } = splitPath(file.path)
  return (
    <Box>
      <Flex
        as="button"
        type="button"
        onClick={() => setOpen((open) => !open)}
        aria-expanded={isOpen}
        title={file.path}
        align="center"
        gap="xs"
        w="full"
        textAlign="left"
        px="xs"
        py="5px"
        borderRadius="sm"
        _hover={{ bg: 'surface.subtle' }}
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      >
        <Flex color="ink.faint" flexShrink={0}>
          {isOpen ? <ChevronDown size={13} aria-hidden /> : <ChevronRight size={13} aria-hidden />}
        </Flex>
        <FileIcon name={file.path} />
        <Flex align="baseline" gap="sm" minW={0} flex={1}>
          <Text as="span" fontSize="12.5px" fontFamily="mono" color="ink" flexShrink={0}>
            {name}
          </Text>
          {folder && (
            <Text as="span" fontSize="11px" fontFamily="mono" color="ink.faint" noOfLines={1} minW={0}>
              {folder}
            </Text>
          )}
        </Flex>
        <Text
          as="span"
          fontSize="10.5px"
          fontFamily="mono"
          color="ink.muted"
          bg="surface.subtle"
          borderRadius="full"
          px="6px"
          flexShrink={0}
        >
          {file.matches.length}
          {file.truncated ? '+' : ''}
        </Text>
      </Flex>
      {isOpen &&
        file.matches.map((match) => (
          <SearchMatchRow
            key={match.line}
            line={match.line}
            text={match.text}
            query={query}
            matchCase={matchCase}
            regex={regex}
            onOpen={() => onOpen(file.path, match.line)}
          />
        ))}
    </Box>
  )
}
