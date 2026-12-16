import type { MouseEvent } from 'react'
import { Box, VStack } from '@chakra-ui/react'
import { PopoverBody, PopoverContent } from '../../atoms/popover'
import { Text } from '../../atoms/text'
import { SearchInput } from '../search-input'
import type { MentionFieldModel } from './use-mention-field'

interface Props {
  mention: MentionFieldModel
  searchPlaceholder: string
  /** Said when nothing matches the search. */
  emptyText: (search: string) => string
}

/** The list a `MentionField` opens: its search, then each match, its label over its description, the one the arrows
 *  are on marked. */
export function MentionPopup({ mention, searchPlaceholder, emptyText }: Props) {
  return (
    <PopoverContent w="440px" maxW="calc(100vw - 32px)" rootProps={{ zIndex: 'popover' }}>
      <PopoverBody p="sm">
        <VStack align="stretch" spacing="xs">
          <SearchInput
            size="sm"
            autoFocus
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            {...mention.searchProps}
          />
          <Box as="ul" role="listbox" aria-label={searchPlaceholder} listStyleType="none" maxH="280px" overflowY="auto">
            {mention.matches.length === 0 ? (
              <Text as="li" fontSize="12.5px" color="ink.muted" px="sm" py="xs">
                {emptyText(mention.search)}
              </Text>
            ) : (
              mention.matches.map((item, index) => (
                <Box
                  as="li"
                  key={item.value}
                  role="option"
                  aria-selected={index === mention.active}
                  onMouseDown={(event: MouseEvent) => {
                    event.preventDefault()
                    mention.pick(item)
                  }}
                  display="flex"
                  flexDirection="column"
                  gap="2px"
                  px="sm"
                  py="6px"
                  borderRadius="sm"
                  cursor="pointer"
                  bg={index === mention.active ? 'surface.raised' : undefined}
                  _hover={{ bg: 'surface.raised' }}
                >
                  <Text variant="mono" fontSize="12.5px" color="ink" isTruncated>
                    {item.label}
                  </Text>
                  {item.description && (
                    <Text fontSize="11px" color="ink.faint" isTruncated>
                      {item.description}
                    </Text>
                  )}
                </Box>
              ))
            )}
          </Box>
        </VStack>
      </PopoverBody>
    </PopoverContent>
  )
}
