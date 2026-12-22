import { Boxes } from 'lucide-react'
import { RecordList, SettingsCard } from '@blacksmith/ui-kit'
import { FoldingGroupEmpty } from '../../folding-group'
import type { EnvironmentOverridesModel } from '../hooks/use-environment-overrides'
import { useServiceEditor } from '../hooks/use-service-editor'
import { OverrideSectionState } from './override-section-state'
import { OverrideServicesSource } from './override-services-source'
import { OverrideServicesStatus } from './override-services-status'
import { ServiceEditDrawer } from './service-edit-drawer'
import { ServiceRow } from './service-row'

/** The services of the Compose file it would deploy: each in a line saying whether the web reaches it, how many run
 *  and its limits, and edited in a drawer. */
export function OverridesServicesCard({ overrides }: { overrides: EnvironmentOverridesModel }) {
  const editor = useServiceEditor(overrides)
  const names = overrides.web.toggles.map((each) => each.name)
  return (
    <SettingsCard
      isOnPage
      icon={<Boxes size={16} aria-hidden />}
      title="Services"
      description="Which the web reaches, how many of each run, and the CPU and memory each may use."
      action={
        <OverrideSectionState isSet={overrides.isSet('services')} onReset={() => overrides.resetSection('services')} />
      }
      footer={<OverrideServicesSource overrides={overrides} />}
      flush
    >
      <OverrideServicesStatus overrides={overrides} />
      {!overrides.isReadingServices && !overrides.servicesError && names.length === 0 && (
        <FoldingGroupEmpty>Its Compose file names no services yet.</FoldingGroupEmpty>
      )}
      {names.length > 0 && (
        <RecordList
          items={names}
          isOnPage
          getItemKey={(name) => name}
          renderItem={(name) => {
            const now = overrides.serviceOf(name)
            return <ServiceRow name={name} row={now.row} web={now.web} onEdit={() => editor.open(name)} />
          }}
        />
      )}
      <ServiceEditDrawer editor={editor} />
    </SettingsCard>
  )
}
