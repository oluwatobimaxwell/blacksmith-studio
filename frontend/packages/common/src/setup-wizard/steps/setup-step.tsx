import { ArrowUpRight, RotateCw } from 'lucide-react'
import { Alert, Button, Flex, Surface, Text } from '@blacksmith/ui-kit'
import { JobConsole } from '../../job-console'
import { TaskRow } from '../components/task-row'
import type { UseProvisioningResult } from '../hooks/use-provisioning'
import { provisioningTasks } from '../utils'

/** What Setup is doing: the check that's running, or the one that
 *  failed with a retry; every check once all are done. */
export function SetupStep({ provisioning }: { provisioning: UseProvisioningResult }) {
  const tasks = provisioningTasks(provisioning)
  const current = tasks.find((task) => task.state !== 'done')
  const shown = current ? [current] : tasks

  return (
    <Flex direction="column" gap="lg">
      {provisioning.errorMessage && <Alert intent="danger">{provisioning.errorMessage}</Alert>}

      <Flex direction="column" gap="sm">
        {shown.map((task) => (
          <TaskRow
            key={task.label}
            task={task}
            onRetry={provisioning.retryBuild}
            isRetrying={provisioning.isRetrying}
          />
        ))}
      </Flex>

      {provisioning.needsInstall && (
        <Surface borderRadius="lg" p="lg">
          <Text variant="muted" mb="md">
            The reviewer App has to be on this repository before the team can review your pull requests.
          </Text>
          <Flex gap="sm" wrap="wrap" justify="flex-end">
            <Button
              variant="subtle"
              size="sm"
              onClick={provisioning.recheck}
              leftIcon={<RotateCw size={14} aria-hidden />}
            >
              I've installed it
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={provisioning.openGithub}
              rightIcon={<ArrowUpRight size={15} aria-hidden />}
            >
              Install on GitHub
            </Button>
          </Flex>
        </Surface>
      )}

      {provisioning.isScaffolding && provisioning.console.lines.length > 0 && (
        <JobConsole
          lines={provisioning.console.lines}
          state={provisioning.console.state}
          reason={provisioning.console.reason}
          emptyLabel="Writing your starter code."
        />
      )}
    </Flex>
  )
}
