import { Box, VStack } from '@chakra-ui/react'
import { DrawerPanel, Flex, Text } from '@blacksmith/ui-kit'
import type { StepGuide } from '../utils'
import { ExternalLinkButton } from '@/shared/components/external-link-button'

interface Props {
  guide: StepGuide
  isOpen: boolean
  onClose: () => void
}

/** How to do a step, in numbered steps, with the places to go to do it. */
export function StepGuideDrawer({ guide, isOpen, onClose }: Props) {
  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="Setup guide"
      title={guide.title}
      subtitle={guide.intro}
      size="sm"
    >
      <VStack align="stretch" spacing="lg">
        <VStack as="ol" align="stretch" spacing="md" listStyleType="none" m={0}>
          {guide.steps.map((step, index) => (
            <Flex as="li" key={step} gap="md" align="flex-start">
              <Box
                display="grid"
                placeItems="center"
                boxSize="22px"
                flexShrink={0}
                borderRadius="full"
                bg="surface.subtle"
                fontSize="12px"
                fontWeight="semibold"
                color="ink.text"
              >
                {index + 1}
              </Box>
              <Text fontSize="sm">{step}</Text>
            </Flex>
          ))}
        </VStack>
        {guide.links && (
          <Flex direction="column" gap="sm">
            {guide.links.map((link) => (
              <ExternalLinkButton key={link.href} href={link.href} size="md" justifyContent="space-between">
                {link.label}
              </ExternalLinkButton>
            ))}
          </Flex>
        )}
      </VStack>
    </DrawerPanel>
  )
}
