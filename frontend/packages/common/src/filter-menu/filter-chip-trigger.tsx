import { forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, LabelChip, Text, type LabelChipProps } from '@blacksmith/ui-kit'

interface Props extends Omit<LabelChipProps, 'children'> {
  /** What it filters by: "Sprint". */
  label: string
  /** The choice that holds. */
  current?: string
  isActive: boolean
}

/** A filter as a chip, "Sprint: All sprints", marked while it narrows the list. A role and a tab stop rather than
 *  `as="button"`, which the menu's trigger does not survive. */
export const FilterChipTrigger = forwardRef<HTMLDivElement, Props>(function FilterChipTrigger(
  { label, current, isActive, ...rest },
  ref,
) {
  return (
    <LabelChip
      ref={ref}
      role="button"
      tabIndex={0}
      size="md"
      borderWidth="1px"
      borderColor={isActive ? 'ink.faint' : 'border'}
      color={isActive ? 'ink' : 'ink.muted'}
      trailing={
        <Box color="ink.faint" display="inline-flex">
          <ChevronDown size={12} aria-hidden />
        </Box>
      }
      {...rest}
    >
      <Flex as="span" align="center" gap="4px" minW={0}>
        <Text as="span" fontSize="inherit" color="ink.faint" flexShrink={0}>
          {label}:
        </Text>
        <Text as="span" fontSize="inherit" color="inherit" maxW="200px" isTruncated>
          {current}
        </Text>
      </Flex>
    </LabelChip>
  )
})
