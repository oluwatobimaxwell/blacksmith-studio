import { SettingsCard } from '@blacksmith/ui-kit'
import type { UseGeneralFormResult } from '../hooks/use-general-form'
import { IdentityForm } from './identity-form'

/** The project's name, description and code. Its owner's to change. */
export function ProjectCard({ form }: { form: UseGeneralFormResult }) {
  return (
    <SettingsCard title="Project" description="How the project is named across the app. Everyone on it sees these.">
      <IdentityForm form={form} />
    </SettingsCard>
  )
}
