import { Skeleton } from '@blacksmith/ui-kit'
import { CurrentStep, SetupFrame, SetupStepsRail, WelcomeStep } from './components'
import { useInstanceSetup } from './hooks'

/** The setup wizard, shown at every address until the instance is set up. */
export default function InstanceSetupPage() {
  const setup = useInstanceSetup()
  return (
    <SetupFrame rail={<SetupStepsRail {...setup.rail} />} progress={setup.isOpen ? setup.progress : 0}>
      {setup.isOpen ? (
        <CurrentStep setup={setup} />
      ) : setup.isChecking ? (
        <Skeleton h="240px" borderRadius="xl" />
      ) : (
        <WelcomeStep onCode={setup.enterCode} error={setup.codeError} />
      )}
    </SetupFrame>
  )
}
