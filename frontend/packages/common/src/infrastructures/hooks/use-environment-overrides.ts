import { useEffect, useMemo, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { getErrorMessage, type DeploySetup, type DeployTarget } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { githubBlobUrl } from '../../codebase-explorer/utils/github-blob-url'
import { useComposeFilePicker } from '../../environments/setup/hooks/use-compose-file-picker'
import { useComposeServices, useSaveEnvironmentOverrides } from '../../queries/deployments'
import { useProjectBranches } from '../../queries/projects'
import { defaultBranchName } from '../utils/default-branch-name'
import { bodyOf, draftOf, type OverridesDraft } from '../utils/environment-overrides-draft'
import { portRowsText } from '../utils/port-pairs'
import { rolloutSummary } from '../utils/rollout-summary'
import type { ServiceEditValues } from '../utils/service-edit-values'
import { clearedSection, isSectionSet, type OverrideSection } from '../utils/environment-override-sections'
import { useConfigServiceRows } from './use-config-service-rows'
import { useConfigWebServices } from './use-config-web-services'

/** What an environment sets differently from the project's settings, in groups, saved at once: an empty field, or a
 *  group put back, follows the project's. A row for each service of the Compose file it would deploy, read on its
 *  branch. */
export function useEnvironmentOverrides(
  projectId: string,
  setup: DeploySetup | undefined,
  environment: DeployTarget | null,
) {
  const toast = useToast()
  const save = useSaveEnvironmentOverrides(projectId)
  const overrides = useMemo(() => environment?.overrides ?? {}, [environment])
  const branches = useProjectBranches(projectId)
  // Its own branch, or the repository's default one by name once it is known.
  const branch = environment?.branch || defaultBranchName(branches.data)
  const saved = useMemo(() => draftOf(overrides, []), [overrides])
  const form = useForm<OverridesDraft>({ defaultValues: saved })
  const { reset, control, setValue } = form
  useEffect(() => reset(saved), [saved, reset])
  const composeFiles = useFieldArray({ control, name: 'composeFiles' })
  const webServices = useFieldArray({ control, name: 'webServices' })
  const draft = form.watch()
  // The file it would deploy as it stands: the one picked, or the project's; read on its branch.
  const serviceFile = draft.composeFile || setup?.compose_file || ''
  const services = useComposeServices(projectId, serviceFile, branch)
  const fileServices = useMemo(() => services.data ?? [], [services.data])
  const names = useMemo(() => fileServices.map((each) => each.name), [fileServices])
  useConfigServiceRows(form, names, saved.services)
  const web = useConfigWebServices(webServices, draft.webServices ?? [], fileServices, setup?.web_services ?? [])
  // Which file the picker is choosing: the Compose file, one laid over it, or a new one to lay over it.
  const [pickingFor, setPickingFor] = useState<'main' | 'new' | number>('main')
  const picker = useComposeFilePicker((path) => {
    if (pickingFor === 'main') setValue('composeFile', path, { shouldDirty: true })
    else if (pickingFor === 'new') composeFiles.append({ path })
    else setValue(`composeFiles.${pickingFor}.path`, path, { shouldDirty: true })
  })

  return {
    register: form.register,
    composeFiles,
    /** The Compose file it deploys, empty for the project's. */
    composeFile: draft.composeFile ?? '',
    /** The branch its files are picked from and its services read on, by name; empty until the default one is known. */
    branch,
    picker,
    /** Opens the picker for the Compose file, one laid over it, or a new one. */
    browse: (target: 'main' | 'new' | number) => {
      setPickingFor(target)
      picker.open()
    },
    /** The path of a file laid over it, as the form has it now. */
    draftFile: (index: number) => draft.composeFiles?.[index]?.path ?? '',
    clearComposeFile: () => setValue('composeFile', '', { shouldDirty: true }),
    /** A file on GitHub, on the branch it is picked from. */
    fileUrl: (path: string) => (path ? githubBlobUrl(setup?.repo_full_name, path, branch || 'HEAD') : null),
    /** The project's own, which an empty field or a group put back follows. */
    defaults: {
      composeFile: setup?.compose_file ?? '',
    },
    /** The Compose file the services are read from, on `branch`. */
    serviceFile,
    isReadingServices: services.isFetching && !services.data,
    servicesError: services.error ? getErrorMessage(services.error) : '',
    web,
    /** A service as its drawer starts: how it runs here now, and what its Compose file says of its ports. */
    serviceOf: (name: string) => {
      const inFile = fileServices.find((each) => each.name === name)
      return {
        row: (draft.services ?? []).find((each) => each.name === name),
        web: web.toggles.find((each) => each.name === name),
        file: { port: inFile?.port ?? null, ports: inFile?.ports ?? [] },
      }
    },
    /** A service's drawer applied to the form, to be saved with the rest. */
    applyService: (name: string, values: ServiceEditValues) => {
      const index = (draft.services ?? []).findIndex((each) => each.name === name)
      if (index >= 0) {
        setValue(
          `services.${index}`,
          {
            name,
            replicas: values.replicas,
            cpus: values.cpus,
            memory: values.memory,
            ports: values.portsMode === 'own' ? portRowsText(values.portRows) : null,
            autoPorts: values.portsMode === 'auto',
          },
          { shouldDirty: true },
        )
      }
      web.set(name, values.isOnWeb, values.port)
    },
    isSet: (section: OverrideSection) => isSectionSet(draft, section),
    /** Puts a group back to the project's, to be saved with the rest. */
    resetSection: (section: OverrideSection) => {
      const cleared = clearedSection(draft, section)
      if (cleared.composeFiles) composeFiles.replace(cleared.composeFiles)
      if (cleared.webServices) webServices.replace(cleared.webServices)
      for (const [key, value] of Object.entries(cleared)) {
        if (key === 'composeFiles' || key === 'webServices') continue
        setValue(key as keyof OverridesDraft, value as never, { shouldDirty: true })
      }
    },
    /** How a deploy replaces what runs as the form stands, in one line. */
    rolloutSummary: rolloutSummary(draft),
    isDirty: form.formState.isDirty,
    isValid: true,
    isSaving: save.isPending,
    discard: () => reset(saved),
    submit: form.handleSubmit((values) => {
      if (!environment) return
      save.mutate(
        { path: { project_id: projectId, target_id: environment.id }, body: bodyOf(values) },
        {
          onSuccess: () =>
            toast({ intent: 'success', title: 'Configuration saved', description: 'It applies from its next deploy.' }),
          onError: (error) =>
            toast({ intent: 'danger', title: 'Could not save the configuration', description: error.message }),
        },
      )
    }),
  }
}

export type EnvironmentOverridesModel = ReturnType<typeof useEnvironmentOverrides>
