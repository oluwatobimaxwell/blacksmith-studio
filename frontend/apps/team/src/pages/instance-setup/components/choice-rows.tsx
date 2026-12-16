import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { RadioRow, RecordFrame, radioStep } from '@blacksmith/ui-kit'

export interface Choice<T extends string> {
  value: T
  title: string
  description: string
  icon: LucideIcon
}

interface Props<T extends string> {
  label: string
  choices: readonly Choice<T>[]
  value: T | undefined
  onChange: (value: T) => void
  /** What the picked choice needs, opened under it. */
  children?: ReactNode
}

/** One of a few choices, as radio rows: each says what it is, the picked one marked, with what it needs under it.
 *  Arrow keys move the pick. */
export function ChoiceRows<T extends string>({ label, choices, value, onChange, children }: Props<T>) {
  const values = choices.map((choice) => choice.value)
  return (
    <Box role="radiogroup" aria-label={label}>
      <RecordFrame>
        {choices.map((choice) => (
          <RadioRow
            key={choice.value}
            icon={choice.icon}
            title={choice.title}
            description={choice.description}
            isPicked={value === choice.value}
            onPick={() => onChange(choice.value)}
            onKeyDown={(event) => {
              const next = radioStep(event, values, choice.value)
              if (next) onChange(next)
            }}
          >
            {children}
          </RadioRow>
        ))}
      </RecordFrame>
    </Box>
  )
}
