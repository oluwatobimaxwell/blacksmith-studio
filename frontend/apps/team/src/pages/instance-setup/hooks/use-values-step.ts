import { useState, type FormEvent } from 'react'
import type { CheckFinding } from '@blacksmith/api'
import { useSaveSetupStep, useSetupStepValues, useTestSetupStep } from '@/api/hooks/instance'
import { FIELD_GROUPS, groupRows, pickedPreset, STEP_PRESETS, type StepPreset, type ValuesStepKey } from '../utils'

/** A step that saves values: the form set out in its groups, the provider picked, saving it, and trying it out where
 *  the step has a test. */
export function useValuesStep(code: string, step: ValuesStepKey, hasTest: boolean, onDone: () => void) {
  const values = useSetupStepValues(code, step)
  const save = useSaveSetupStep(code, step)
  const test = useTestSetupStep(code)
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [finding, setFinding] = useState<CheckFinding | null>(null)
  const [chosenPreset, setChosenPreset] = useState<string | null>(null)
  const draft = { ...Object.fromEntries((values.data ?? []).map((row) => [row.name, row.value])), ...edits }

  const change = (name: string, value: string) => setEdits((current) => ({ ...current, [name]: value }))
  const fill = (preset: Record<string, string>) => setEdits((current) => ({ ...current, ...preset }))
  const presets = STEP_PRESETS[step]
  const pickPreset = (preset: StepPreset) => {
    setChosenPreset(preset.key)
    fill(preset.values)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setFinding(null)
    save.mutate(
      { path: { step }, body: { values: draft } },
      {
        onSuccess: () => {
          if (!hasTest) return onDone()
          test.mutate(
            { path: { step } },
            {
              onSuccess: (found) => (found.status === 'passed' ? onDone() : setFinding(found)),
            },
          )
        },
      },
    )
  }

  return {
    groups: groupRows(values.data ?? [], FIELD_GROUPS[step]),
    presets,
    pickedPreset: presets && pickedPreset(presets, chosenPreset, draft),
    pickPreset,
    isLoading: values.isLoading,
    draft,
    change,
    fill,
    submit,
    isSaving: save.isPending || test.isPending,
    fieldErrors: save.fieldErrors,
    errorMessage: save.errorMessage ?? test.errorMessage,
    finding,
  }
}
