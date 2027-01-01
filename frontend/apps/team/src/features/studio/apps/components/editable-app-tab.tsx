import { Box } from '@chakra-ui/react'
import { ArtifactAgentFrame } from '@/features/docs/components/artifact-agent-frame'
import { ScreenFrame } from '@/shared/components/screen-frame'
import { screenWidthPx } from '@/shared/utils/screen-widths'
import type { StudioBranch } from '../../utils/studio-branch'
import type { AppTabEditing } from '../hooks/use-app-tab-editing'
import { useEditableAppTab } from '../hooks/use-editable-app-tab'
import type { AppIdentity } from '../utils/app-identity'
import { AppCodeView } from './app-code-view'
import { AppDetailsDrawer } from './app-details-drawer'
import { fullScreenBox } from '../utils/full-screen-box'
import { AppDock } from './app-dock'
import type { AppScreenFrame } from '../utils/app-screen-frame'
import { AppScreen } from './app-screen'

interface Props {
  screen: AppScreenFrame | null
  /** Changes whenever the screen must start again, as when its files change. */
  screenKey: string
  identity: AppIdentity | null
  editing: AppTabEditing
  work: StudioBranch
}

/** An app's tab for someone who can edit it: its screen on the width picked, or its code, under its floating bar, and
 *  the chat's agent framed round it while it works on the app. The screen stays loaded while the code is shown. */
export function EditableAppTab({ screen, screenKey, identity, editing, work }: Props) {
  const tab = useEditableAppTab(editing, screen?.src ?? '')
  return (
    <Box {...fullScreenBox(tab.fullScreen.isOpen)} flex={1} minH={0} display="flex" flexDirection="column">
      <Box display={tab.view === 'preview' ? 'flex' : 'none'} flex={1} minH={0} flexDirection="column">
        <ScreenFrame widthPx={screenWidthPx(tab.viewport)}>
          <AppScreen key={screenKey} frame={screen} app={identity} picking={tab.frame} onAskFix={tab.askFix} />
        </ScreenFrame>
      </Box>
      {tab.view === 'code' && <AppCodeView work={work} appId={editing.appId} tab={editing} />}
      {editing.atWork && (
        <ArtifactAgentFrame
          noun="app"
          onStop={editing.atWork.stop}
          agent={{ name: editing.atWork.name, avatar: editing.atWork.avatar }}
        />
      )}
      <AppDock tab={tab} />
      <AppDetailsDrawer work={work} appId={editing.appId} isOpen={tab.details.isOpen} onClose={tab.details.close} />
    </Box>
  )
}
