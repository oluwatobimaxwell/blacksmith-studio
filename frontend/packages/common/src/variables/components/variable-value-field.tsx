import { VStack } from '@chakra-ui/react'
import { MentionField, Text, type MentionFieldProps } from '@blacksmith/ui-kit'
import { useVariableValueField } from '../hooks/use-variable-value-field'
import type { ReferenceCatalog } from '../utils/reference-catalog'
import { REFERENCE_TRIGGERS } from '../utils/reference-triggers'

interface Props extends Omit<MentionFieldProps, 'items' | 'triggers' | 'onInsert' | 'insertLabel'> {
  /** What its value can refer to, picked with `@` or `{env.`; none where nothing resolves references. */
  references?: ReferenceCatalog
  /** The variable's own name, which its value never refers to. */
  ownKey?: string
  /** In a one-line row: no button or notes under it, the row saying how to pick a reference instead. */
  isCompact?: boolean
}

/** A variable's value, with references to its environment and other variables picked into it, and what is wrong with
 *  how one is written, or one the environment does not have now, said under it. */
export function VariableValueField({
  references,
  ownKey = '',
  isCompact = false,
  value,
  error,
  helper,
  ...fieldProps
}: Props) {
  const field = useVariableValueField(value, references, ownKey, isCompact)
  return (
    <MentionField
      {...fieldProps}
      value={value}
      items={field.items}
      triggers={references ? REFERENCE_TRIGGERS : []}
      insertLabel={references && !isCompact ? 'Insert a reference' : undefined}
      searchPlaceholder="Search services, fields and variables"
      error={error || field.problem}
      helper={
        field.notes.length || helper ? (
          <VStack as="span" align="stretch" spacing="2px">
            {helper}
            {field.notes.map((note) => (
              <Text as="span" key={note} fontSize="inherit" color="inherit">
                {note}
              </Text>
            ))}
          </VStack>
        ) : undefined
      }
    />
  )
}
