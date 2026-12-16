import { Check, X } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { LiveDot } from '@blacksmith/ui-kit'
import { STAGE_MARKS, type DeployStage } from '../utils/deploy-stages'

/** A deploy stage's mark: a tick when done, a cross when it failed, a pulse while under way, a dot still to come. */
export function StageMark({ stage }: { stage: DeployStage }) {
  return (
    <Box
      w="20px"
      h="20px"
      borderRadius="full"
      display="grid"
      placeItems="center"
      flexShrink={0}
      {...STAGE_MARKS[stage.status]}
    >
      {stage.status === 'done' && <Check size={11} aria-hidden />}
      {stage.status === 'failed' && <X size={11} aria-hidden />}
      {stage.status === 'active' && <LiveDot intent="working" size="sm" />}
      {stage.status === 'waiting' && <Box w="5px" h="5px" borderRadius="full" bg="currentColor" />}
    </Box>
  )
}
