import { useMemo } from 'react'
import { getErrorMessage } from '@blacksmith/api'
import { useVariableSetEditor } from '../../environments/tabs/variable-set/hooks/use-variable-set-editor'
import { ownScopes, SHARED_SCOPES } from '../../environments/tabs/variable-set/utils/variable-set-scopes'
import {
  targetVariableQueryKeys,
  useCreateTargetVariable,
  useImportTargetVariables,
  useResolvedTargetVariables,
  useTargetVariables,
} from '../../queries/deployments'
import { hasVariableReferences } from '../../variables/utils/has-variable-references'
import { referenceCatalog } from '../../variables/utils/reference-catalog'
import { useEnvironmentServiceNames } from './use-environment-service-names'
import { useEnvironmentRedeploy } from './use-environment-redeploy'
import { useOpenEnvironment } from './use-open-environment'

const NONE: never[] = []

/** An environment's Variables: its own, which everything it deploys reads, and the shared ones every environment
 *  reads under them, both added, imported, changed and removed here, each with references shown as they resolve and
 *  suggested as they are typed; and deploying it again once they change. */
export function useEnvironmentVariables() {
  const { section, environment, isMissing } = useOpenEnvironment()
  const { projectId } = section
  const targetId = environment?.id ?? ''
  const name = environment?.name ?? ''
  const listing = useTargetVariables(projectId, targetId)
  const shared = listing.data?.shared ?? NONE
  const own = listing.data?.own ?? NONE
  const resolved = useResolvedTargetVariables(projectId, targetId, hasVariableReferences([...shared, ...own]))
  const create = useCreateTargetVariable(projectId, targetId)
  const importing = useImportTargetVariables(projectId, targetId)
  const services = useEnvironmentServiceNames(projectId, section.setup, environment)
  const references = useMemo(
    () => referenceCatalog(services, [...new Set([...shared, ...own].map((each) => each.key))]),
    [services, shared, own],
  )
  const path = { project_id: projectId, target_id: targetId }

  const editor = useVariableSetEditor(projectId, {
    name,
    isShared: false,
    scopes: [...ownScopes(name), ...SHARED_SCOPES],
    shownIn: targetVariableQueryKeys(projectId, targetId),
    shared,
    own,
    resolved: resolved.data?.variables,
    references,
    ownTitle: `${name} only`,
    isPending: listing.isPending,
    loadError: listing.error ? getErrorMessage(listing.error) : '',
    isSaving: create.isPending,
    isImporting: importing.isPending,
    save: ({ scope, ...body }, callbacks) =>
      create.mutate({ path, body: { ...body, shared: scope === 'shared' } }, callbacks),
    send: ({ scope, ...body }, callbacks) =>
      importing.mutate({ path, body: { ...body, shared: scope === 'shared' } }, callbacks),
  })

  return {
    ...editor,
    environment,
    isMissing,
    isSectionLoading: section.isLoading,
    redeploy: useEnvironmentRedeploy(projectId, environment, section.hrefs.environment(environment?.id ?? '')),
  }
}
