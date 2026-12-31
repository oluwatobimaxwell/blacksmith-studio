import { Box } from '@chakra-ui/react'
import { Info } from 'lucide-react'
import { WizardTips } from '@blacksmith/common/project-wizard'
import { Badge, Flex, Heading, IconButton, Text, Tooltip, useDisclosure } from '@blacksmith/ui-kit'
import { SETUP_STEPS, STEP_GUIDES } from '../utils'
import { ExternalLinkButton } from '@/shared/components/external-link-button'
import { StepGuideDrawer } from './step-guide-drawer'

interface Props {
  index: number
  title: string
  description: string
  /** Setup can finish without this step. */
  isOptional?: boolean
  /** Notes about where this step stands, such as an account already made. */
  bullets?: string[]
}

/** The step's mark and title, what it asks, the place to go first, and its guide behind the info button. */
export function StepHeading({ index, title, description, isOptional, bullets }: Props) {
  const guideDrawer = useDisclosure()
  const step = SETUP_STEPS[index] ?? SETUP_STEPS[0]
  const guide = STEP_GUIDES[step.key]
  const Icon = step.icon
  return (
    <Box>
      <Flex align="center" gap="md">
        <Flex
          boxSize="44px"
          flexShrink={0}
          align="center"
          justify="center"
          borderRadius="lg"
          bg="surface.subtle"
          borderWidth="1px"
          borderColor="border.subtle"
          color="brand"
        >
          <Icon size={20} aria-hidden />
        </Flex>
        <Box minW={0}>
          <Text variant="eyebrow">
            Step {index + 1} of {SETUP_STEPS.length} · {step.phase}
          </Text>
          <Flex align="center" gap="xs" mt="2px">
            <Heading size="lg">{title}</Heading>
            {isOptional && <Badge intent="neutral">Optional</Badge>}
            <Tooltip label="How to do this step">
              <IconButton
                aria-label={guide.title}
                icon={<Info size={16} />}
                variant="subtle"
                size="sm"
                onClick={guideDrawer.onOpen}
              />
            </Tooltip>
          </Flex>
        </Box>
      </Flex>
      <Text variant="muted" mt="md" maxW="560px">
        {description}
      </Text>
      {guide.action && (
        <ExternalLinkButton href={guide.action.href} mt="md">
          {guide.action.label}
        </ExternalLinkButton>
      )}
      {bullets && (
        <Box mt="sm">
          <WizardTips tips={bullets} />
        </Box>
      )}
      <StepGuideDrawer guide={guide} isOpen={guideDrawer.isOpen} onClose={guideDrawer.onClose} />
    </Box>
  )
}
