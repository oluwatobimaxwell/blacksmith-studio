'use client'

import { Box } from '@chakra-ui/react'
import { Flex, IconButton, Input, Text } from '@ui-kit/atoms'
import { ArrowUp } from 'lucide-react'
import { EARLY_ACCESS_LINK } from '@/lib/nav'
import { useWaitlistForm } from './hooks/use-waitlist-form'
import { WaitlistJoined } from './waitlist-joined'

/** An email and a round send button, in one box like a chat input, for the self-hosted download. */
export function WaitlistForm() {
  const waitlist = useWaitlistForm()
  if (waitlist.joinedEmail) return <WaitlistJoined email={waitlist.joinedEmail} />

  return (
    <Box as="form" onSubmit={waitlist.onSubmit} w="full">
      <Box
        bg="surface.paper"
        borderWidth="1px"
        borderColor="border"
        borderRadius="18px"
        pt="18px"
        pb="sm"
        pl="20px"
        pr="14px"
        boxShadow="0 6px 20px rgba(0,0,0,0.05)"
        _focusWithin={{ borderColor: 'ink.faint' }}
      >
        <Box
          as="label"
          htmlFor="waitlist-email"
          position="absolute"
          w="1px"
          h="1px"
          overflow="hidden"
          clipPath="inset(50%)"
        >
          Work email
        </Box>
        <Input
          id="waitlist-email"
          type="email"
          required
          placeholder="you@company.com"
          autoComplete="email"
          variant="unstyled"
          h="24px"
          fontSize="16px"
          {...waitlist.register('email', { required: true })}
        />
        <Flex align="center" justify="space-between" gap="sm" mt="md">
          <Text fontSize="13px" color="ink.faint">
            For the self-hosted download
          </Text>
          <IconButton
            type="submit"
            aria-label={EARLY_ACCESS_LINK.label}
            icon={<ArrowUp size={16} />}
            variant="primary"
            size="sm"
            borderRadius="full"
            isLoading={waitlist.isSending}
          />
        </Flex>
      </Box>
      <Box
        as="input"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        position="absolute"
        left="-9999px"
        {...waitlist.register('website')}
      />
      {waitlist.errorText && (
        <Text mt="sm" fontSize="13px" color="danger" role="alert">
          {waitlist.errorText}
        </Text>
      )}
    </Box>
  )
}
