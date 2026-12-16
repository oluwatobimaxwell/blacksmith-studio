import { Check } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { ProjectBranch } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  branch: ProjectBranch
  isCurrent: boolean
  onPick: () => void
}

/** One branch in the base branch picker: its name, the repository's default marked, ticked when the chat starts from
 *  it. */
export function BaseBranchRow({ branch, isCurrent, onPick }: Props) {
  return (
    <Box
      as="button"
      type="button"
      role="menuitemradio"
      aria-checked={isCurrent}
      onClick={onPick}
      display="flex"
      alignItems="center"
      gap="sm"
      w="full"
      px="sm"
      py="6px"
      borderRadius="md"
      textAlign="left"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
    >
      <Text as="span" fontFamily="mono" fontSize="12px" color="ink" noOfLines={1} flex={1} minW={0}>
        {branch.name}
      </Text>
      {branch.is_default && (
        <Text as="span" fontSize="11px" color="ink.faint" flexShrink={0}>
          default
        </Text>
      )}
      <Flex w="14px" color="brand" flexShrink={0}>
        {isCurrent && <Check size={13} aria-hidden />}
      </Flex>
    </Box>
  )
}
