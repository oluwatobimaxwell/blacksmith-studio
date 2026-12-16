'use client'

import { HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { CheckCircle2 } from 'lucide-react'

export function WaitlistJoined({ email }: { email: string }) {
  return (
    <HStack role="status" spacing="sm" color="ink.subtle" justify="center" py="md">
      <CheckCircle2 size={18} strokeWidth={1.75} aria-hidden />
      <Text fontSize="15px">
        You&apos;re on the list. We&apos;ll write to <strong>{email}</strong> when it&apos;s ready.
      </Text>
    </HStack>
  )
}
