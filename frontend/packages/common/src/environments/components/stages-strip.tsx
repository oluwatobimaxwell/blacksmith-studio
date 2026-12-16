import { Flex, Text } from '@blacksmith/ui-kit'
import { StageStepper } from '../tabs/deployment/components/stage-stepper'
import type { DeployStage } from '../tabs/deployment/utils/deploy-stages'

/** Across the foot of a deploy's head, under a hairline: its stages one after another, named small before them. */
export function StagesStrip({ label, stages }: { label: string; stages: DeployStage[] }) {
  return (
    <Flex
      position="relative"
      direction={{ base: 'column', md: 'row' }}
      align={{ base: 'flex-start', md: 'center' }}
      gap="md"
      mt="lg"
      pt="lg"
      borderTopWidth="1px"
      borderColor="border.subtle"
    >
      <Text as="span" variant="eyebrow" color="ink.faint" flexShrink={0}>
        {label}
      </Text>
      <StageStepper stages={stages} direction="across" />
    </Flex>
  )
}
