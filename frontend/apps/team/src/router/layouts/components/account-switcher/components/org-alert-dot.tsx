import { Box } from '@chakra-ui/react'
import { useOrgAlerts } from '@/pages/org/sections/overview-section/hooks/use-org-alerts'

/** A dot beside a workspace when something there needs a manager, in
 *  the tone of the most pressing alert. Shown for every workspace, so it
 *  surfaces while you are in another one. Alerts are manager-gated, so a
 *  workspace you only work in never has one. */
export function OrgAlertDot({ workspaceId }: { workspaceId: string }) {
  const { topAlert } = useOrgAlerts(workspaceId)
  if (!topAlert) return null
  return (
    <Box
      w="9px"
      h="9px"
      borderRadius="full"
      bg={topAlert.tone}
      border="2px solid"
      borderColor="surface.paper"
      role="img"
      aria-label="Needs attention"
    />
  )
}
