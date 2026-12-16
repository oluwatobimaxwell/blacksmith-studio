import { CheckboxField } from '@blacksmith/ui-kit'

interface Props {
  isChecked: boolean
  onChange: (isChecked: boolean) => void
}

/** In a deploy's confirm dialog: build its images again from scratch rather than from what the server cached. */
export function RebuildImagesField({ isChecked, onChange }: Props) {
  return (
    <CheckboxField
      label="Rebuild images from scratch"
      helper="Builds every image again without the build cache, and pulls its base images fresh. Slower."
      isChecked={isChecked}
      onChange={(event) => onChange(event.target.checked)}
    />
  )
}
