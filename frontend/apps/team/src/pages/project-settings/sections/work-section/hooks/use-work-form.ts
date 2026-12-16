import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useToast } from '@blacksmith/ui-kit'
import { QaPerformedByEnum, type Project } from '@blacksmith/api'
import { useUpdateProject } from '@/api/hooks/projects'
import { workSchema, type WorkFormValues } from '../utils/schema'

export interface UseWorkFormResult {
  /** Switches rather than inputs, so each comes back as a value and a
   *  setter. Changes are staged and saved together by the save bar. */
  aiTeammatesEnabled: boolean
  setAiTeammatesEnabled: (value: boolean) => void
  qaEnabled: boolean
  setQaEnabled: (value: boolean) => void
  qaPerformedBy: WorkFormValues['qa_performed_by']
  setQaPerformedBy: (value: WorkFormValues['qa_performed_by']) => void
  designReviewEnabled: boolean
  setDesignReviewEnabled: (value: boolean) => void
  testEnvironmentUrl: string
  setTestEnvironmentUrl: (value: string) => void
  testEnvironmentUrlError: string | undefined
  isDirty: boolean
  isSubmitting: boolean
  submit: () => void
  discard: () => void
}

const toDefaults = (project: Project): WorkFormValues => ({
  ai_teammates_enabled: project.ai_teammates_enabled ?? false,
  qa_enabled: project.qa_enabled ?? false,
  qa_performed_by: project.qa_performed_by ?? QaPerformedByEnum.OWNER,
  design_review_enabled: project.design_review_enabled ?? false,
  test_environment_url: project.test_environment_url ?? '',
})

/** How work on the project is done, staged until saved. Only what
 *  changed is sent. */
export function useWorkForm(project: Project): UseWorkFormResult {
  const toast = useToast()
  const update = useUpdateProject()
  const defaults = useMemo(() => toDefaults(project), [project])

  const {
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isDirty, dirtyFields, errors },
  } = useForm<WorkFormValues>({
    resolver: zodResolver(workSchema),
    defaultValues: defaults,
  })

  useEffect(() => {
    reset(defaults)
  }, [defaults, reset])

  const submit = handleSubmit((values) => {
    const changed = Object.keys(dirtyFields) as (keyof WorkFormValues)[]
    const body = Object.fromEntries(changed.map((key) => [key, values[key]]))

    update.mutate(
      { path: { id: project.id }, body },
      {
        onSuccess: (next) => {
          reset(toDefaults(next))
          toast({ intent: 'success', title: 'Changes saved' })
        },
        onError: () => {
          toast({
            intent: 'danger',
            title: 'Could not save changes',
            description: 'Something went wrong. Try again in a moment.',
          })
        },
      },
    )
  })

  const stage =
    <K extends keyof WorkFormValues>(key: K) =>
    (value: WorkFormValues[K]) =>
      setValue(key, value as never, { shouldDirty: true })

  return {
    aiTeammatesEnabled: watch('ai_teammates_enabled'),
    setAiTeammatesEnabled: stage('ai_teammates_enabled'),
    qaEnabled: watch('qa_enabled'),
    setQaEnabled: stage('qa_enabled'),
    qaPerformedBy: watch('qa_performed_by'),
    setQaPerformedBy: stage('qa_performed_by'),
    designReviewEnabled: watch('design_review_enabled'),
    setDesignReviewEnabled: stage('design_review_enabled'),
    testEnvironmentUrl: watch('test_environment_url'),
    setTestEnvironmentUrl: stage('test_environment_url'),
    testEnvironmentUrlError: errors.test_environment_url?.message,
    isDirty,
    isSubmitting: update.isPending,
    submit,
    discard: () => reset(defaults),
  }
}
