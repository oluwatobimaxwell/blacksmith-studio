import { Rocket } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, ConfirmModal, Text } from '@blacksmith/ui-kit'
import { RebuildImagesField } from '../../environments/components/rebuild-images-field'
import type { DeployEnvironmentModel } from '../hooks/use-deploy-environment'

interface Props {
  deploying: DeployEnvironmentModel
  /** Large in an empty state, its one way in. */
  isLarge?: boolean
  /** "Deploy again" after one failed. */
  label?: string
}

/** Deploying the environment, asked first: what it deploys and where, and whether to rebuild its images from scratch;
 *  or to add a server when it has none. */
export function DeployEnvironmentButton({ deploying, isLarge = false, label = 'Deploy' }: Props) {
  const { question } = deploying
  return (
    <>
      <Button
        variant="primary"
        size={isLarge ? 'md' : 'sm'}
        leftIcon={<Rocket size={isLarge ? 16 : 13} aria-hidden />}
        onClick={deploying.ask}
        isLoading={deploying.isDeploying}
        loadingText="Deploying"
      >
        {label}
      </Button>
      <ConfirmModal
        isOpen={deploying.isAsking}
        onClose={deploying.cancel}
        onConfirm={question.confirm}
        isLoading={deploying.isDeploying}
        title={question.title}
        description={
          deploying.offersRebuild ? (
            <VStack align="stretch" spacing="md">
              <Text>{question.description}</Text>
              <RebuildImagesField isChecked={deploying.rebuilds} onChange={deploying.setRebuilds} />
            </VStack>
          ) : (
            question.description
          )
        }
        confirmLabel={question.confirmLabel}
        cancelLabel="Not now"
      />
    </>
  )
}
