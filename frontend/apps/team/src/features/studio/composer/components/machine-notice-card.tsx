import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { enterMotion } from '@/shared/utils/enter-motion'
import type { MachineNotice } from '../utils/machine-notice'

interface Props {
  notice: MachineNotice | null
}

/** A quiet card over the composer while the chat's machine is not as it should be: what is wrong, in a line, and
 *  what happens next. Nothing while all is well. */
export function MachineNoticeCard({ notice }: Props) {
  if (!notice) return null
  const Icon = notice.icon
  return (
    <Box
      role="status"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
      bg="transparent"
      w="full"
      maxW="448px"
      px="14px"
      py="12px"
      animation={enterMotion.rise}
    >
      <Flex align="center" gap="10px" color="ink.muted">
        <Icon size={14} aria-hidden />
        <Text fontSize="sm" color="ink">
          {notice.title}
        </Text>
      </Flex>
      <Text mt="sm" fontSize="13px" color="ink.muted" lineHeight="1.45">
        {notice.text}
      </Text>
    </Box>
  )
}
