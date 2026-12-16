import type { FormEvent } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { parseApiError } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useCreateWorkspace } from '../../queries/organizations'
import { useWorkspaceTrial } from './use-workspace-trial'
import { useWorkspaceApp, workspaceKindOption } from '../../workspace-app'
import type { WorkspaceKind } from '../../workspace-app/types'
import { groupByHandoff, handoffFor, workspaceSetupSchema, type WorkspaceSetupValues } from '../utils'
import type { CreatedWorkspace } from '../types'

interface Args {
  /** Pre-picked kind; this app's first when none. */
  initialKind?: WorkspaceKind
  /** Billing email to start from, usually the person's own. */
  defaultBillingEmail?: string
  /** Called with the new workspace's id once it exists. */
  onCreated: (workspace: CreatedWorkspace) => void
}

/** A new workspace: its kind, and for a school or hiring one, its name
 *  and billing email. A personal one takes both from its owner. A kind
 *  the other app is for is sent there instead of created here. */
export function useWorkspaceSetupForm({ initialKind: picked, defaultBillingEmail = '', onCreated }: Args) {
  const app = useWorkspaceApp()
  const initialKind = picked ?? app.kinds[0] ?? 'personal'
  const toast = useToast()
  const create = useCreateWorkspace()
  const trial = useWorkspaceTrial()
  const form = useForm<WorkspaceSetupValues>({
    resolver: zodResolver(workspaceSetupSchema),
    defaultValues: { kind: initialKind, name: '', billingEmail: defaultBillingEmail },
  })
  const kind = form.watch('kind')
  const elsewhere = handoffFor(kind, app)
  const needsDetails = !elsewhere && kind !== 'personal'
  const trialNote = elsewhere ? undefined : trial.noteFor(kind)

  const createHere = form.handleSubmit((values) => {
    const body =
      values.kind === 'personal'
        ? { kind: values.kind }
        : { kind: values.kind, name: values.name, billing_email: values.billingEmail }
    create.mutate(
      { body },
      {
        onSuccess: (workspace) => {
          if (workspace?.id) {
            // A personal workspace opens as usual and asks for a plan when one is needed.
            const needsPlan = values.kind !== 'personal' && trial.needsPlan(values.kind)
            onCreated({ id: workspace.id, kind: values.kind, needsPlan })
          }
        },
        onError: (error) => {
          toast({ intent: 'danger', title: "Couldn't create the workspace", description: parseApiError(error).message })
        },
      },
    )
  })

  const submit = (event?: FormEvent) => {
    if (!elsewhere) return createHere(event)
    event?.preventDefault()
    window.location.assign(elsewhere.url)
  }

  return {
    form,
    reset: () => form.reset({ kind: initialKind, name: '', billingEmail: defaultBillingEmail }),
    kind,
    kindOption: workspaceKindOption(app, kind),
    /** Whether there is more than one kind to pick from. */
    asksKind: app.setupKinds.length > 1,
    /** The kinds to pick from in this app, those set up here first. */
    kindGroups: groupByHandoff(app.setupKinds, app),
    /** Where the picked kind continues, when this app leaves it to another. */
    elsewhere,
    needsDetails,
    pickKind: (next: WorkspaceKind) => form.setValue('kind', next),
    trial,
    /** Why the chosen kind starts without a trial, if it does. */
    trialNote,
    /** Whether the picked kind has anything to open under its row. */
    hasPickedDetails: Boolean(elsewhere || trialNote || needsDetails),
    submit,
    isCreating: create.isPending,
  }
}

export type WorkspaceSetupFormModel = ReturnType<typeof useWorkspaceSetupForm>
