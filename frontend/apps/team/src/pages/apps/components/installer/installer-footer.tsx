import { Link } from 'react-router-dom'
import { Button } from '@blacksmith/ui-kit'
import type { AppInstaller } from '../../hooks'

interface Props {
  installer: AppInstaller
  onClose: () => void
}

/** The installer's buttons for the step it is on. */
export function InstallerFooter({ installer, onClose }: Props) {
  const { step, review, choice, pageLink, confirm, restart } = installer
  if (step === 'done')
    return (
      <>
        {pageLink && (
          <Button variant="secondary" as={Link} to={pageLink.to} state={pageLink.state} onClick={onClose}>
            View its page
          </Button>
        )}
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </>
    )
  return (
    <>
      <Button variant="subtle" onClick={onClose}>
        Cancel
      </Button>
      {step === 'refused' && (
        <Button variant="primary" onClick={restart}>
          Choose another file
        </Button>
      )}
      {(step === 'review' || step === 'adding') && review && (
        <Button variant="primary" onClick={confirm} isLoading={step === 'adding'} isDisabled={!choice.isComplete}>
          {review.installed ? `Update to ${review.version}` : `Add ${review.name}`}
        </Button>
      )}
    </>
  )
}
