import { ChevronDown, Users, UserRoundX } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { ActionMenu, Avatar } from '@blacksmith/ui-kit'
import { MEMBER_UNASSIGNED, memberLabel, type MemberOption } from '../../utils/member-filter'
import { memberFilterItems } from './member-filter-items'
import { MemberFilterIcon } from './member-filter-icon'

interface Props {
  /** Who can be picked, you first. */
  options: readonly MemberOption[]
  /** Offer the work no one holds. */
  hasUnassigned?: boolean
  /** A member's key, `MEMBER_UNASSIGNED`, or null for anyone. */
  selected: string | null
  onChange: (next: string | null) => void
  /** What it narrows, for a screen reader: "Whose tickets". */
  ariaLabel: string
}

/** Narrows work to one person's, or no one's: a quiet line naming who is picked, with their face, raised while it
 *  narrows anything; the menu has anyone, then you and everyone else, then unassigned. The trigger holds one row,
 *  as `ActionMenu`'s button wraps what it holds in a block. */
export function MemberFilter({ options, hasUnassigned = false, selected, onChange, ariaLabel }: Props) {
  const current = options.find((option) => option.key === selected) ?? null
  const isNarrowed = selected !== null
  const label = memberLabel(selected, options)
  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        <Box
          display="inline-flex"
          h="28px"
          pl={current ? '4px' : 'sm'}
          pr="sm"
          maxW="200px"
          borderRadius="full"
          borderWidth="1px"
          borderColor={isNarrowed ? 'border' : 'transparent'}
          bg={isNarrowed ? 'surface.raised' : 'transparent'}
          color={isNarrowed ? 'ink' : 'ink.muted'}
          cursor="pointer"
          userSelect="none"
          transition="background-color 0.12s ease, color 0.12s ease"
          _hover={{ bg: 'surface.raised', color: 'ink' }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus', outlineOffset: '2px' }}
          role="button"
          tabIndex={0}
          aria-label={`${ariaLabel}: ${label}`}
        >
          <Flex
            as="span"
            align="center"
            gap="6px"
            h="full"
            minW={0}
            fontSize="13px"
            fontWeight={500}
            whiteSpace="nowrap"
          >
            {current ? (
              <Avatar size="xs" boxSize="20px" flexShrink={0} name={current.name} src={current.avatarUrl} />
            ) : (
              <MemberFilterIcon icon={selected === MEMBER_UNASSIGNED ? UserRoundX : Users} />
            )}
            <Box as="span" minW={0} isTruncated>
              {label}
            </Box>
            <Box as="span" display="inline-flex" flexShrink={0} color="ink.faint">
              <ChevronDown size={12} aria-hidden />
            </Box>
          </Flex>
        </Box>
      }
      items={memberFilterItems({ options, hasUnassigned, selected, onChange })}
      listProps={{ minW: '220px', maxH: '320px', overflowY: 'auto' }}
    />
  )
}
