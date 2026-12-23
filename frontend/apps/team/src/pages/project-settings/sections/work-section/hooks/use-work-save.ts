export interface WorkSave {
  isDirty: boolean
  isSubmitting: boolean
  submit: () => void
  discard: () => void
}

/** One save bar for the Work page's forms: it saves and discards only the ones with changes. */
export function useWorkSave(forms: WorkSave[]): WorkSave {
  const dirty = forms.filter((form) => form.isDirty)
  return {
    isDirty: dirty.length > 0,
    isSubmitting: forms.some((form) => form.isSubmitting),
    submit: () => dirty.forEach((form) => form.submit()),
    discard: () => dirty.forEach((form) => form.discard()),
  }
}
