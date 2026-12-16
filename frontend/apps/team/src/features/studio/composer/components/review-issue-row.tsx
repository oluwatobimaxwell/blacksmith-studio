import { Check } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ReviewIssueRow as Row } from '../hooks/use-review-issues'

/** One review note not yet resolved: its state, where it is and what it says, added to the next message on a click,
 *  and marked once it is. */
export function ReviewIssueRow({ issue }: { issue: Row }) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={issue.onAdd}
      disabled={issue.isAdded}
      w="full"
      textAlign="left"
      align="flex-start"
      gap="sm"
      px="sm"
      py="6px"
      borderRadius="md"
      _hover={{ bg: issue.isAdded ? undefined : 'surface.raised' }}
      cursor={issue.isAdded ? 'default' : 'pointer'}
      aria-label={issue.isAdded ? `${issue.text}, added` : `Add to the message: ${issue.text}`}
    >
      <Box aria-hidden flexShrink={0} mt="6px" w="6px" h="6px" borderRadius="full" bg={issue.dot} />
      <Flex direction="column" flex={1} minW={0}>
        <Text fontSize="12.5px" color="ink" noOfLines={2}>
          {issue.text}
        </Text>
        <Flex
          align="center"
          gap="5px"
          color="ink.faint"
          minW={0}
          sx={{ '& svg': { width: '12px', height: '12px', flexShrink: 0 } }}
        >
          {issue.icon}
          <Text fontSize="11.5px" fontFamily="mono" color="inherit" noOfLines={1}>
            {issue.where}
          </Text>
        </Flex>
      </Flex>
      {issue.isAdded && (
        <Box color="success" display="inline-flex" flexShrink={0} mt="2px">
          <Check size={13} aria-hidden />
        </Box>
      )}
    </Flex>
  )
}
