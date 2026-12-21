import { EnvironmentSwitcher } from '@/features/infrastructures'
import { ShellPageHead } from '@blacksmith/common/shell-page'
import { useInfrastructuresEnvironment, useInfrastructureTabs } from '../hooks'

/** Over the environment's page: the title, the environment open in its switcher, and its pages as tabs. */
export function InfrastructuresHead() {
  const environment = useInfrastructuresEnvironment()
  const tabs = useInfrastructureTabs(environment?.current.id ?? null)
  return (
    <ShellPageHead
      title="Infrastructure"
      actions={
        environment && (
          <EnvironmentSwitcher
            current={environment.current}
            face={environment.face}
            items={environment.items}
            onSelect={environment.onSwitch}
            onAdd={environment.onAdd}
            isFilter
          />
        )
      }
      tabs={tabs}
    />
  )
}
