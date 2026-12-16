import { useEffect } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { useScaffoldOptions } from '../../queries/scaffold'
import { StackPicker, useStackChoice, type StackAnswer } from '../../stack-picker'
import type { ScaffoldChoice } from '../types'

interface StarterCodeProps {
  scaffold: ScaffoldChoice
  onChange: (stack: StackAnswer, isAnswer: boolean) => void
}

/** What to write into the empty repo first. Neither half is a real
 *  answer: they start it themselves. */
export function StarterCode({ scaffold, onChange }: StarterCodeProps) {
  const { data } = useScaffoldOptions()
  const choice = useStackChoice({
    offered: data?.project_types ?? [],
    allowNothing: true,
    restore: scaffold.isAnswered ? scaffold : null,
  })

  const { projectType, backendFramework, frontendFramework, isTouched } = choice
  useEffect(() => {
    onChange({ projectType, backendFramework, frontendFramework }, isTouched)
  }, [onChange, projectType, backendFramework, frontendFramework, isTouched])

  return (
    <Flex direction="column" gap="sm">
      <Text variant="eyebrow" color="ink.faint">
        Starter code
      </Text>
      <StackPicker choice={choice} />
    </Flex>
  )
}
