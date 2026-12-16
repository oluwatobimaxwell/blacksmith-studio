export type TaskState = 'running' | 'done' | 'blocked' | 'failed'

export interface ProvisioningTask {
  label: string
  detail: string
  state: TaskState
}

interface ProvisioningFacts {
  repoFullName: string
  isInstalled: boolean
  needsInstall: boolean
  isReady: boolean
  isFailed: boolean
  isBuilding: boolean
  isScaffolding: boolean
  failureReason: string
}

/** The two checks Setup runs, as lines that say what is happening. */
export function provisioningTasks(p: ProvisioningFacts): ProvisioningTask[] {
  return [
    {
      label: 'Reviewer access',
      detail: p.isInstalled
        ? `The reviewer can reach ${p.repoFullName}.`
        : p.needsInstall
          ? 'Install the reviewer App on this repository.'
          : 'Checking whether the reviewer can reach your repository.',
      state: p.isInstalled ? 'done' : p.needsInstall ? 'blocked' : 'running',
    },
    {
      label: 'Code Sandbox',
      detail: p.isReady
        ? 'Your code is on our servers. The team can read it.'
        : p.isFailed
          ? p.failureReason || 'That build stopped before it finished.'
          : p.isScaffolding
            ? 'Writing your starter code, then pulling a copy in.'
            : 'Pulling a copy of your repository onto our servers.',
      state: p.isReady ? 'done' : p.isFailed ? 'failed' : p.isBuilding ? 'running' : 'blocked',
    },
  ]
}
