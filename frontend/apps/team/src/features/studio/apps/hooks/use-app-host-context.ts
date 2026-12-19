import { useColorMode } from '@chakra-ui/react'
import { canvasPalette } from '@blacksmith/ui-kit'
import { useCurrentUserId } from '@blacksmith/common/org'
import { useCurrentProject } from '@/shared/hooks'
import type { StudioBranch } from '../../utils/studio-branch'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import type { HostContext } from '@blacksmith/apps-sdk/protocol'

/** Where an app's screen is open, as it is told: the page's colours, and the workspace, project, chat, branch and
 *  person. */
export function useAppHostContext(subject: StudioSubject, work: StudioBranch | null): HostContext {
  const { colorMode } = useColorMode()
  const { workspaceId, projectId } = useCurrentProject()
  const personId = useCurrentUserId()
  const theme = colorMode === 'dark' ? 'dark' : 'light'
  return {
    theme,
    styles: { variables: canvasPalette(theme) },
    studio: {
      workspaceId: workspaceId ?? '',
      projectId,
      chat: { kind: subject.kind, id: subjectId(subject) },
      branch: work?.branch ?? '',
      personId,
    },
  }
}
