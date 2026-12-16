import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useToast } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useUpdateProject } from '@/api/hooks/projects'
import { generalSchema, type GeneralFormValues } from '../utils/schema'

interface UseGeneralFormArgs {
  project: Project
}

export interface UseGeneralFormResult {
  register: ReturnType<typeof useForm<GeneralFormValues>>['register']
  errors: {
    name: string | undefined
    description: string | undefined
    code: string | undefined
  }
  isDirty: boolean
  isValid: boolean
  isSubmitting: boolean
  submit: () => void
  discard: () => void
}

const toDefaults = (project: Project): GeneralFormValues => ({
  name: project.name,
  description: project.description ?? '',
  code: project.code ?? '',
})

export function useGeneralForm({ project }: UseGeneralFormArgs): UseGeneralFormResult {
  const toast = useToast()
  const update = useUpdateProject()

  const defaults = useMemo(() => toDefaults(project), [project])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isValid, dirtyFields },
  } = useForm<GeneralFormValues>({
    resolver: zodResolver(generalSchema),
    defaultValues: defaults,
    mode: 'onChange',
  })

  useEffect(() => {
    reset(defaults)
  }, [defaults, reset])

  const submit = handleSubmit((values) => {
    const body: Partial<GeneralFormValues> = {}
    if (dirtyFields.name) body.name = values.name
    if (dirtyFields.description) body.description = values.description
    if (dirtyFields.code) body.code = values.code

    update.mutate(
      { path: { id: project.id }, body },
      {
        onSuccess: (next) => {
          reset(toDefaults(next))
          toast({ intent: 'success', title: 'Changes saved' })
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: 'Could not save changes',
            description: err instanceof Error ? err.message : 'Something went wrong. Try again in a moment.',
          })
        },
      },
    )
  })

  return {
    register,
    errors: {
      name: errors.name?.message,
      description: errors.description?.message,
      code: errors.code?.message,
    },
    isDirty,
    isValid,
    isSubmitting: update.isPending,
    submit,
    discard: () => reset(defaults),
  }
}
