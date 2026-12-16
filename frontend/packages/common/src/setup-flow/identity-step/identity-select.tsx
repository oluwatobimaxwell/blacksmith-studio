import { ChevronsUpDown } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Switcher, Text } from '@blacksmith/ui-kit'
import type { IdentityOption } from '../../identity-options'

interface IdentitySelectProps {
  label: string
  placeholder: string
  options: IdentityOption[]
  value: string | null
  onSelect: (id: string) => void
  /** A filter earns its place over nine options, not over three. */
  isSearchable?: boolean
}

/**
 * One question, one control.
 *
 * This step used to be twelve cards stacked down the page: three
 * archetypes with a paragraph each, then nine disciplines in a grid.
 * Every word of it was true and none of it fitted on a screen, so the
 * two questions read as a document to study rather than two answers to
 * give. The blurb still matters at the moment of choosing, so it lives
 * in the list; once chosen, the answer keeps one line of it and the
 * page moves on.
 */
export function IdentitySelect({
  label,
  placeholder,
  options,
  value,
  onSelect,
  isSearchable = false,
}: IdentitySelectProps) {
  const selected = options.find((option) => option.id === value) ?? null

  return (
    <Flex direction="column" gap="sm">
      <Text fontSize="13px" fontWeight={600} color="ink">
        {label}
      </Text>

      <Switcher
        current={selected ?? { id: '', label: placeholder }}
        items={options}
        onSelect={(item) => onSelect(item.id)}
        isSearchable={isSearchable}
        searchPlaceholder="Search"
        matchWidth
        trigger={
          <Flex
            as="button"
            type="button"
            align="center"
            justify="space-between"
            gap="sm"
            w="full"
            px="md"
            py="sm"
            borderRadius="md"
            bg="surface.paper"
            border="1px solid"
            borderColor={selected ? 'border' : 'border.subtle'}
            transition="border-color 0.14s ease"
            _hover={{ borderColor: 'ink.faint' }}
            _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
          >
            <Flex align="center" gap="sm" minW={0}>
              {selected?.avatar && (
                <Box color="ink.muted" flexShrink={0}>
                  {selected.avatar}
                </Box>
              )}
              <Text
                fontSize="14px"
                fontWeight={selected ? 600 : 400}
                color={selected ? 'ink' : 'ink.faint'}
                isTruncated
              >
                {selected?.label ?? placeholder}
              </Text>
            </Flex>
            <Box color="ink.faint" flexShrink={0}>
              <ChevronsUpDown size={14} aria-hidden />
            </Box>
          </Flex>
        }
      />

      {selected?.detail && (
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.5">
          {selected.detail}
        </Text>
      )}
    </Flex>
  )
}
