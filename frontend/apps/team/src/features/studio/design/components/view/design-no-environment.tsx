import { Link } from 'react-router-dom'
import { Rocket } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Button, EmptyState } from '@blacksmith/ui-kit'
import type { DesignViewState } from '../../hooks/use-design-view'
import { noEnvironmentCopy } from '../../utils/no-environment-copy'
import { FixPreviewButton } from './fix-preview-button'

type Props = { view: Pick<DesignViewState, 'isTicket' | 'isFailed' | 'canManage' | 'settingsHref' | 'openPreview'> }

/** Nothing to look at yet, with the teammate offered to fix it. A ticket is looked at on its own feature environment,
 *  deployed from the Go live page; other work on the project's test environment, which whoever manages the project
 *  sets in the work settings, until its branch has one of its own. */
export function DesignNoEnvironment({ view }: Props) {
  const { icon: Icon, title, description } = noEnvironmentCopy(view)
  return (
    <EmptyState
      flex={1}
      justify="center"
      icon={<Icon size={22} aria-hidden />}
      title={title}
      description={description}
      action={
        <HStack spacing="sm">
          <FixPreviewButton />
          {view.isTicket && (
            <Button onClick={view.openPreview} variant="secondary" leftIcon={<Rocket size={14} aria-hidden />}>
              Go live
            </Button>
          )}
          {!view.isTicket && !view.isFailed && view.canManage && (
            <Button as={Link} to={view.settingsHref} variant="secondary">
              Set the test environment
            </Button>
          )}
        </HStack>
      }
    />
  )
}
