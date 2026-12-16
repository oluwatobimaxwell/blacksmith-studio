'use client'

import { Box, SimpleGrid } from '@chakra-ui/react'
import { Button, Text, TextField, TextareaField } from '@ui-kit/atoms'
import { SegmentedControl } from '@ui-kit/molecules/segmented-control'
import { HOSTING_CHOICES } from '@/data/dedicated/hosting-choices'
import { DedicatedSent } from './dedicated-sent'
import { useDedicatedForm } from './hooks/use-dedicated-form'

/** Asking us to set the studio up: who you are, your company, where it should run, and anything else. */
export function DedicatedForm() {
  const form = useDedicatedForm()
  return (
    <Box
      id="talk-to-us"
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="20px"
      p={{ base: 'lg', md: 'xl' }}
    >
      {form.sentFrom ? (
        <DedicatedSent email={form.sentFrom} />
      ) : (
        <Box as="form" onSubmit={form.onSubmit} noValidate>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing="md">
            <TextField
              label="Your name"
              autoComplete="name"
              error={form.errors.name && 'Your name, please.'}
              {...form.register('name', { required: true })}
            />
            <TextField
              label="Work email"
              type="email"
              autoComplete="email"
              error={form.errors.email && 'An email address we can reply to.'}
              {...form.register('email', { required: true, pattern: /\S+@\S+\.\S+/ })}
            />
          </SimpleGrid>
          <Box mt="md">
            <TextField
              label="Company"
              autoComplete="organization"
              error={form.errors.company && 'Your company, please.'}
              {...form.register('company', { required: true })}
            />
          </Box>
          <Box mt="md">
            <Text fontSize="14px" fontWeight={500} mb="sm">
              Where should it run?
            </Text>
            <SegmentedControl
              options={HOSTING_CHOICES}
              value={form.hosting}
              onChange={form.setHosting}
              size="sm"
              ariaLabel="Where should it run"
            />
          </Box>
          <Box mt="md">
            <TextareaField
              label="Anything else"
              helper="Your team's size, when you would like to start, or any question."
              rows={4}
              {...form.register('notes')}
            />
          </Box>
          <Box
            as="input"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            position="absolute"
            left="-9999px"
            {...form.register('website')}
          />
          {form.errorText && (
            <Text mt="md" fontSize="13.5px" color="danger" role="alert">
              {form.errorText}
            </Text>
          )}
          <Button
            type="submit"
            variant="primary"
            mt="lg"
            h="44px"
            px="xl"
            borderRadius="full"
            isLoading={form.isSending}
          >
            Send
          </Button>
        </Box>
      )}
    </Box>
  )
}
