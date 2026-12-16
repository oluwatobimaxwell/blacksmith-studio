import type { ReactNode, RefObject } from 'react'
import { X } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Avatar, Heading, IconButton, Modal, ModalBody, ModalContent, ModalOverlay, Text } from '../../atoms'
import { gradients } from '../../theme/gradients'

export interface ProfileModalProps {
  isOpen: boolean
  onClose: () => void
  /** Whose panel this is. */
  person: { name: string; avatarUrl?: string | null }
  /** A short label on the band: what this moment is, when it is more than meeting someone. */
  eyebrow?: ReactNode
  /** Beside the name: pronouns, or a badge. */
  nameAside?: ReactNode
  /** Under the name: their role, and where they sit. */
  subtitle?: ReactNode
  /** What they say, or what is about to happen, at reading size. */
  message?: ReactNode
  /** A quieter line under the message. */
  note?: ReactNode
  /** Actions, or a pager, on a rule of their own. */
  footer?: ReactNode
  /** Returns focus here on close. */
  finalFocusRef?: RefObject<HTMLElement | null>
  /** False to keep the page behind scrollable. */
  blockScrollOnMount?: boolean
}

/**
 * One person, up close: a portrait straddling a dark band, their name and
 * role, then what they have to say, and a footer for what to do next.
 * The person is the subject of the panel rather than a thumbnail attached
 * to a heading.
 */
export function ProfileModal({
  isOpen,
  onClose,
  person,
  eyebrow,
  nameAside,
  subtitle,
  message,
  note,
  footer,
  finalFocusRef,
  blockScrollOnMount = true,
}: ProfileModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      isCentered
      blockScrollOnMount={blockScrollOnMount}
      finalFocusRef={finalFocusRef as RefObject<HTMLElement>}
    >
      <ModalOverlay />
      <ModalContent overflow="hidden">
        <IconButton
          aria-label="Close"
          icon={<X size={16} aria-hidden />}
          variant="ghost"
          size="sm"
          onClick={onClose}
          position="absolute"
          top="sm"
          right="sm"
          zIndex={2}
          color="slate.400"
          _hover={{ color: 'white', bg: 'whiteAlpha.200' }}
        />
        <Box position="relative" h="104px" bg="surface.spotlight" overflow="hidden">
          <Box
            position="absolute"
            top="-90px"
            right="-70px"
            w="260px"
            h="260px"
            background={gradients.cardGlowDarkStrong}
            pointerEvents="none"
          />
          <Box
            position="absolute"
            bottom="-120px"
            left="-60px"
            w="220px"
            h="220px"
            background={gradients.cardGlowDarkSubtle}
            pointerEvents="none"
          />
          {eyebrow && (
            <Text
              as="span"
              position="absolute"
              top="md"
              left="lg"
              fontFamily="mono"
              fontSize="10px"
              fontWeight={600}
              letterSpacing="0.18em"
              textTransform="uppercase"
              color="slate.400"
            >
              {eyebrow}
            </Text>
          )}
        </Box>

        <ModalBody pb="lg" pt="0">
          <Flex direction="column" gap="md" mt="-38px" position="relative">
            <Avatar
              name={person.name}
              src={person.avatarUrl ?? undefined}
              size="xl"
              w="76px"
              h="76px"
              borderWidth="3px"
              borderColor="surface.paper"
            />
            <Flex direction="column" gap="xs">
              <Flex align="center" gap="sm" wrap="wrap">
                <Heading as="h2" size="md" color="ink" letterSpacing="-0.015em">
                  {person.name}
                </Heading>
                {nameAside}
              </Flex>
              {subtitle && (
                <Text fontSize="13px" color="ink.muted">
                  {subtitle}
                </Text>
              )}
            </Flex>
            {message && (
              <Box
                fontSize="14px"
                color="ink"
                lineHeight="1.7"
                pt="md"
                mt="sm"
                borderTop="1px solid"
                borderColor="border.subtle"
              >
                {message}
              </Box>
            )}
            {note && (
              <Text fontSize="12.5px" color="ink.faint" lineHeight="1.6">
                {note}
              </Text>
            )}
          </Flex>
        </ModalBody>

        {footer && (
          <Flex
            align="center"
            justify="space-between"
            gap="sm"
            px="lg"
            py="md"
            borderTop="1px solid"
            borderColor="border.subtle"
          >
            {footer}
          </Flex>
        )}
      </ModalContent>
    </Modal>
  )
}
