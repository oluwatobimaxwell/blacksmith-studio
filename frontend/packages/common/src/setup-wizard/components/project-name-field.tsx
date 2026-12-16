import { TextField } from '@blacksmith/ui-kit'

interface ProjectNameFieldProps {
  name: string
  onChange: (name: string) => void
  /** Where the name came from, said in the helper. */
  source: 'product' | 'repo'
}

export function ProjectNameField({ name, onChange, source }: ProjectNameFieldProps) {
  return (
    <TextField
      label="Project name"
      helper={`Taken from the ${source}. Change it if you'd rather call it something else.`}
      value={name}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
