import { MessageSquarePlus } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface AddCommentCtaProps {
  onClick: () => void
}

export function AddCommentCta({ onClick }: AddCommentCtaProps) {
  return (
    <Flex
      as="button"
      type="button"
      align="center"
      gap="sm"
      w="100%"
      px="sm"
      py="sm"
      borderRadius="md"
      border="1px dashed"
      borderColor="border"
      bg="transparent"
      color="ink.faint"
      cursor="pointer"
      transition="border-color 0.12s ease, color 0.12s ease, background-color 0.12s ease"
      _hover={{
        borderColor: 'ink.faint',
        color: 'ink.muted',
        bg: 'surface.subtle',
      }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      onClick={onClick}
    >
      <MessageSquarePlus size={14} aria-hidden />
      <Text as="span" fontSize="12.5px" fontWeight={500} color="inherit">
        Add comment
      </Text>
    </Flex>
  )
}
