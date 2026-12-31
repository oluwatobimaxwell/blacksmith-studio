import { Alert, Flex, SegmentedControl, SettingsSectionPage } from '@blacksmith/ui-kit'
import { StopTurnConfirm } from '@/features/studio/sandboxes'
import { useOrgContext } from '../../components/org-context'
import { SandboxMachines } from './components'
import { useSandboxesSection } from './hooks'
import { MACHINE_VIEW_OPTIONS, type MachineView } from './utils'

/** The workspace's sandboxes, on the page: a grid or list switch in the head, a warning while every one it may have is
 *  in use, then each one as a machine, to free. */
export default function SandboxesSection() {
  const { workspaceId } = useOrgContext()
  const section = useSandboxesSection(workspaceId)
  return (
    <SettingsSectionPage
      title="Sandboxes"
      description="The machines your agents work in, shared by every project in the workspace."
      isLoading={section.isLoading}
      actions={
        <SegmentedControl<MachineView>
          ariaLabel="Show the machines as"
          size="sm"
          isFullWidth={false}
          options={MACHINE_VIEW_OPTIONS}
          value={section.view}
          onChange={section.onView}
        />
      }
    >
      <Flex direction="column" gap="xl">
        {section.full && (
          <Alert intent="warning" title={section.full.title}>
            {section.full.description}
          </Alert>
        )}
        {section.usage && (
          <SandboxMachines
            usage={section.usage}
            view={section.view}
            items={section.items}
            freeingId={section.freeingId}
            onFree={section.onFree}
          />
        )}
      </Flex>
      <StopTurnConfirm
        entry={section.toStop}
        isStopping={section.isStopping}
        onStop={section.onStop}
        onKeep={section.onKeep}
      />
    </SettingsSectionPage>
  )
}
