import { Flex, Skeleton, Text } from '@blacksmith/ui-kit'
import { StackOptionGroup } from './stack-option-group'
import type { useStackChoice } from './hooks/use-stack-choice'

interface StackPickerProps {
  choice: ReturnType<typeof useStackChoice>
  /** What is said under the two controls when neither half is set.
   *  Only the empty-repository route allows that, and only there does
   *  it mean anything. */
  nothingLabel?: string
}

/**
 * What we write into the repository, as the two halves' options laid
 * out side by side.
 *
 * One question rather than two. The shape used to be asked first and
 * the backend second, which put "how much of it" and "what it is
 * written in" on the same panel as separate decisions when they are
 * two halves of one answer. Picking the halves says both.
 *
 * The line underneath is the whole point of the arrangement: it says
 * what the two controls add up to, in the words the rest of the
 * product uses, so nobody has to work out that a backend and a
 * frontend is what we call fullstack.
 */
export function StackPicker({ choice, nothingLabel = 'Nothing. You start it yourself.' }: StackPickerProps) {
  if (choice.isLoading) {
    return (
      <Flex direction="column" gap="sm">
        <Skeleton height="96px" />
        <Skeleton height="96px" />
      </Flex>
    )
  }

  return (
    <Flex direction="column" gap="lg">
      <StackOptionGroup
        label="Backend"
        options={choice.backendOptions}
        value={choice.backend}
        onChange={choice.chooseBackend}
      />
      <StackOptionGroup
        label="Frontend"
        options={choice.frontendOptions}
        value={choice.frontend}
        onChange={choice.chooseFrontend}
      />

      <Flex align="baseline" gap="sm" wrap="wrap" px="md" py="sm" borderRadius="md" bg="surface.subtle">
        <Text fontSize="13px" color="ink" fontWeight={600}>
          {choice.summary || nothingLabel}
        </Text>
        {choice.stackLine && (
          <Text as="span" variant="mono" fontSize="11px" color="ink.faint">
            {choice.stackLine}
          </Text>
        )}
      </Flex>
    </Flex>
  )
}
