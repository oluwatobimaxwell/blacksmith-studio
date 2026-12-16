import { deploymentsSetupComposeServicesListOptions, useApiQuery } from '@blacksmith/api'

/** The services a Compose file in the project's repository defines, on `branch` or the default branch, each with the
 *  port it says it listens on. A file that is not there or not valid is an answer, not a blip: no retries. */
export function useComposeServices(projectId: string, composeFile: string, branch = '') {
  return useApiQuery({
    ...deploymentsSetupComposeServicesListOptions({
      path: { project_id: projectId },
      query: branch ? { file: composeFile, branch } : { file: composeFile },
    }),
    enabled: !!projectId && !!composeFile,
    retry: false,
  })
}
