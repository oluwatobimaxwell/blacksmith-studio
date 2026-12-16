import { Search, X } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, IconButton, Input, InputGroup, InputLeftElement, InputRightElement, Spinner } from '@blacksmith/ui-kit'
import type { CodeSearch } from '../../hooks/use-code-search'
import { SearchToggle } from './search-toggle'

/** The search's box: what to look for, with matching case and reading it as a pattern switched on beside it. */
export function SearchBox({ search }: { search: CodeSearch }) {
  return (
    <InputGroup size="sm">
      <InputLeftElement pointerEvents="none" color="ink.faint" h="full">
        {search.isSearching ? <Spinner size="xs" /> : <Search size={14} aria-hidden />}
      </InputLeftElement>
      <Input
        ref={search.inputRef}
        value={search.text}
        onChange={(e) => search.setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && search.text) {
            e.stopPropagation()
            search.clear()
          }
        }}
        placeholder="Search the code"
        aria-label="Search the code"
        variant="filled"
        borderRadius="md"
        fontFamily="mono"
        fontSize="13px"
        h="34px"
        pr="96px"
        spellCheck={false}
        autoComplete="off"
      />
      <InputRightElement w="auto" h="full" pr="xs">
        <Flex align="center" gap="2px">
          {search.text && (
            <IconButton
              aria-label="Clear the search"
              icon={<X size={12} />}
              size="xs"
              variant="ghost"
              onClick={search.clear}
            />
          )}
          <Box w="1px" h="14px" bg="border.subtle" mx="2px" />
          <SearchToggle label="Match case" isOn={search.matchCase} onToggle={search.toggleCase}>
            Aa
          </SearchToggle>
          <SearchToggle label="Use a regular expression" isOn={search.regex} onToggle={search.toggleRegex}>
            .*
          </SearchToggle>
        </Flex>
      </InputRightElement>
    </InputGroup>
  )
}
