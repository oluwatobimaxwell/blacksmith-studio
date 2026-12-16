import type { EnvironmentKindEnum } from '@blacksmith/api'
import { RecordList } from '@blacksmith/ui-kit'
import { ENVIRONMENT_TYPES } from '../utils/environment-presets'
import { EnvironmentChoiceRow } from './environment-choice-row'

interface Props {
  value: EnvironmentKindEnum
  onChange: (kind: EnvironmentKindEnum) => void
}

/** Each type an environment can have, with what it is for; the one it has checked. */
export function EnvironmentTypePicker({ value, onChange }: Props) {
  return (
    <RecordList
      items={[...ENVIRONMENT_TYPES]}
      getItemKey={(type) => type.kind}
      renderItem={(type) => (
        <EnvironmentChoiceRow
          icon={type.icon}
          title={type.label}
          description={type.description}
          isPicked={type.kind === value}
          onPick={() => onChange(type.kind)}
        />
      )}
    />
  )
}
