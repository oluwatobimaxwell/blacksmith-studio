import { SimpleGrid } from '@chakra-ui/react'
import { Badge, Button, OptionCard, SettingsCard, useDisclosure } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useDeliverySwitchDialog } from '../hooks'
import { DELIVERY_MODES } from '../utils'
import { DeliveryModeGuide } from './delivery-mode-guide'
import { DeliverySwitchModal } from './delivery-switch-modal'

/** How the project runs, Sprints or Flow, side by side: the other one opens what switching would change. */
export function DeliveryModeCard({ project }: { project: Project }) {
  const dialog = useDeliverySwitchDialog(project)
  const guide = useDisclosure()

  return (
    <SettingsCard
      title="How work runs"
      description="Pick the other way to see what would change. Nothing moves until you confirm."
      action={
        <Button variant="subtle" size="sm" onClick={guide.onOpen}>
          How each works
        </Button>
      }
    >
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing="md">
        {Object.values(DELIVERY_MODES).map(({ mode, title, icon: Icon, description }) => {
          const isCurrent = mode === dialog.current
          return (
            <OptionCard
              key={mode}
              icon={<Icon size={16} />}
              title={title}
              description={description}
              isSelected={isCurrent}
              badge={
                isCurrent && (
                  <Badge intent="success" size="sm">
                    Current
                  </Badge>
                )
              }
              aria-label={isCurrent ? `${title}, current` : dialog.words.action}
              onClick={isCurrent ? undefined : dialog.open}
            />
          )
        })}
      </SimpleGrid>
      <DeliverySwitchModal dialog={dialog} />
      <DeliveryModeGuide isOpen={guide.isOpen} onClose={guide.onClose} />
    </SettingsCard>
  )
}
