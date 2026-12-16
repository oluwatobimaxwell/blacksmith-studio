import { Link as RouterLink } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Button, Dialog, Flex, Text } from '@blacksmith/ui-kit'
import { planNeededCopy, planNeededHref, type WriteBlock } from './plan-needed-copy'
import { PlanNeededPoints } from './plan-needed-points'
import { usePlanNeededHrefs } from './use-plan-needed-hrefs'

export interface PlanNeededDialogProps {
  isOpen: boolean
  onClose: () => void
  block: WriteBlock
  /** What they were about to do, said after "to": "invite people". */
  action: string
}

/** `PlanNeededCard` as a dialog: opened in place of a form the
 *  workspace can't send right now, before anyone fills it in. Leads to
 *  the host's own billing pages. */
export function PlanNeededDialog({ isOpen, onClose, block, action }: PlanNeededDialogProps) {
  const copy = planNeededCopy(block, action)
  const hrefs = usePlanNeededHrefs()
  if (!copy) return null
  // A link the host can't build yet would lead nowhere: leave it out.
  const href = planNeededHref(copy, hrefs)
  const { icon: Icon } = copy
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={copy.title}
      icon={
        <Box as="span" display="inline-flex" color={copy.glow}>
          <Icon size={18} aria-hidden />
        </Box>
      }
      footer={
        <Flex gap="sm">
          <Button variant="subtle" onClick={onClose}>
            Not now
          </Button>
          {href && (
            <Button as={RouterLink} to={href} variant="primary">
              {copy.cta}
            </Button>
          )}
        </Flex>
      }
    >
      <Flex direction="column" gap="md">
        <Text variant="body">{copy.body}</Text>
        <PlanNeededPoints points={copy.points} />
      </Flex>
    </Dialog>
  )
}
