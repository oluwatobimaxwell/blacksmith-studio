import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsListQueryKey,
  organizationsPartialUpdateMutation,
  organizationsRetrieveQueryKey,
  parseApiError,
  useApiMutation,
  type Organization,
} from '@blacksmith/api'
import { orgGeneralSchema, type OrgGeneralFormValues } from './schema'

export interface UseOrgGeneralFormOptions {
  organization: Organization
}

export interface UseOrgGeneralFormResult {
  register: ReturnType<typeof useForm<OrgGeneralFormValues>>['register']
  errors: {
    name: string | undefined
    billing_email: string | undefined
  }
  isDirty: boolean
  isValid: boolean
  isSubmitting: boolean
  submit: () => void
  discard: () => void
}

const toDefaults = (org: Organization): OrgGeneralFormValues => ({
  name: org.name,
  billing_email: org.billing_email ?? '',
  interview_required: org.interview_required ?? false,
})

/**
 * Form + mutation wiring for the shared org "General" panel. Sends
 * a partial PATCH — only dirty fields go into the body so a name
 * change doesn't overwrite the billing email (and vice-versa).
 * Invalidates both the list and retrieve caches so pickers and the
 * layout header pick up the new name.
 */
export function useOrgGeneralForm({ organization }: UseOrgGeneralFormOptions): UseOrgGeneralFormResult {
  const toast = useToast()
  const update = useApiMutation({
    ...organizationsPartialUpdateMutation(),
    invalidateKeys: [organizationsListQueryKey(), organizationsRetrieveQueryKey({ path: { org_id: organization.id } })],
  })

  const defaults = useMemo(() => toDefaults(organization), [organization])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isValid, dirtyFields, isSubmitting },
  } = useForm<OrgGeneralFormValues>({
    resolver: zodResolver(orgGeneralSchema),
    defaultValues: defaults,
    mode: 'onChange',
  })

  useEffect(() => {
    reset(defaults)
  }, [defaults, reset])

  const submit = handleSubmit((values) => {
    const body: Partial<OrgGeneralFormValues> = {}
    if (dirtyFields.name) body.name = values.name
    if (dirtyFields.billing_email) body.billing_email = values.billing_email
    if (dirtyFields.interview_required) {
      body.interview_required = values.interview_required
    }
    if (Object.keys(body).length === 0) return

    update.mutate(
      { path: { org_id: organization.id }, body },
      {
        onSuccess: (next) => {
          reset(toDefaults(next))
          toast({ intent: 'success', title: 'Changes saved' })
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: 'Could not save changes',
            description: parseApiError(err).message,
          })
        },
      },
    )
  })

  const discard = () => reset(defaults)

  return {
    register,
    errors: {
      name: errors.name?.message,
      billing_email: errors.billing_email?.message,
    },
    isDirty,
    isValid,
    isSubmitting: isSubmitting || update.isPending,
    submit,
    discard,
  }
}
