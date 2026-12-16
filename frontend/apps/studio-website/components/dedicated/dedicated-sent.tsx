'use client'

import { VStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { CheckCircle2 } from 'lucide-react'

/** After the form is sent: that it went, and where the answer will come. */
export function DedicatedSent({ email }: { email: string }) {
  return (
    <VStack role="status" spacing="sm" py="xl" textAlign="center">
      <CheckCircle2 size={28} strokeWidth={1.6} aria-hidden />
      <Text fontSize="18px" fontWeight={500}>
        Thanks, we have your request.
      </Text>
      <Text fontSize="14.5px" color="ink.muted">
        We will reply to <strong>{email}</strong> to talk it through.
      </Text>
    </VStack>
  )
}
