import type { InstanceSetup } from '../hooks'
import { GithubStep } from './github-step'
import { OwnerStep } from './owner-step'
import { ReviewStep } from './review-step'
import { SystemCheckStep } from './system-check-step'
import { ValuesStep } from './values-step'
import { WorkspaceStep } from './workspace-step'

/** The step on screen, once the code is in. */
export function CurrentStep({ setup }: { setup: InstanceSetup }) {
  const { code, step, index, next, back } = setup
  switch (step.key) {
    case 'welcome':
      return null
    case 'checks':
      return <SystemCheckStep code={code} index={index} onDone={next} />
    case 'github':
      return <GithubStep code={code} index={index} onDone={next} onBack={back} />
    case 'owner':
      return (
        <OwnerStep
          code={code}
          index={index}
          savedEmail={setup.state?.owner_email ?? ''}
          onBack={back}
          onDone={(owner) => {
            if (owner) setup.setOwner(owner)
            next()
          }}
        />
      )
    case 'workspace':
      return (
        <WorkspaceStep
          code={code}
          index={index}
          savedName={setup.state?.workspace_name ?? ''}
          onDone={next}
          onBack={back}
        />
      )
    case 'review':
      return <ReviewStep code={code} index={index} owner={setup.owner} onBack={back} onEdit={setup.goTo} />
    default:
      return (
        <ValuesStep
          key={step.key}
          code={code}
          step={step.key}
          index={index}
          isOptional={setup.isOptional}
          hasTest={setup.hasTest}
          onDone={next}
          onBack={back}
        />
      )
  }
}
