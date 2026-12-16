import type { ClipboardEvent } from 'react'
import { Lock, LockOpen, Plus } from 'lucide-react'
import { Box, HStack, Stack, VStack } from '@chakra-ui/react'
import { Button, IconButton, Text, TextField, Tooltip } from '@blacksmith/ui-kit'
import type { VariableFormModel } from '../../../../variables/hooks/use-variable-form'
import { VariableValueField } from '../../../../variables/components/variable-value-field'
import { MASKED, NO_AUTOFILL } from '../../../../variables/utils/field-masking'
import { REFERENCE_HINT } from '../../../../variables/utils/reference-triggers'
import { ScopeMenu } from './scope-menu'

interface Props {
  form: VariableFormModel
  /** Pasting a whole `.env` into the name imports it instead. */
  onKeyPaste: (event: ClipboardEvent<HTMLInputElement>) => void
}

/** At the top of the list: a variable added in one line, its name, its value with whether it is a secret, and where
 *  it goes when there is a choice. Enter adds it and clears the line for the next. */
export function QuickAddRow({ form, onKeyPaste }: Props) {
  const error = form.errors.key?.message ?? form.errors.value?.message
  return (
    <VStack
      as="form"
      align="stretch"
      spacing="xs"
      px={{ base: 'md', md: 'lg' }}
      py="md"
      bg="surface.canvas"
      borderBottom="1px solid"
      borderColor="border.subtle"
      onSubmit={(event) => {
        event.preventDefault()
        form.submit()
      }}
    >
      <Stack direction={{ base: 'column', md: 'row' }} spacing="sm" align={{ base: 'stretch', md: 'center' }}>
        <Box flex={{ md: 2 }} minW={0}>
          <TextField
            aria-label="Name"
            placeholder="NEW_VARIABLE"
            size="sm"
            fontFamily="mono"
            spellCheck={false}
            {...NO_AUTOFILL}
            onPaste={onKeyPaste}
            {...form.register('key', { setValueAs: (raw: string) => raw.trim().toUpperCase() })}
          />
        </Box>
        <Box flex={{ md: 3 }} minW={0}>
          <VariableValueField
            aria-label="Value"
            placeholder="Value"
            size="sm"
            fontFamily="mono"
            spellCheck={false}
            {...NO_AUTOFILL}
            sx={form.isSecret ? MASKED : undefined}
            value={form.value}
            onChange={form.setValue}
            references={form.references}
            ownKey={form.ownKey}
            isCompact
            rightElement={
              <Tooltip
                label={form.isSecret ? 'Secret: never shown again once added' : 'Not a secret: shown in the list'}
              >
                <IconButton
                  aria-label={form.isSecret ? 'Secret' : 'Not a secret'}
                  aria-pressed={form.isSecret}
                  size="xs"
                  variant="ghost"
                  icon={form.isSecret ? <Lock size={13} aria-hidden /> : <LockOpen size={13} aria-hidden />}
                  color={form.isSecret ? 'accent' : 'ink.faint'}
                  onClick={() => form.setSecret(!form.isSecret)}
                />
              </Tooltip>
            }
          />
        </Box>
        <HStack spacing="sm" justify="flex-end" flexShrink={0}>
          {form.hasScopeChoice && <ScopeMenu form={form} />}
          <Button
            type="submit"
            variant="primary"
            size="sm"
            leftIcon={<Plus size={13} aria-hidden />}
            isLoading={form.isSaving}
          >
            Add
          </Button>
        </HStack>
      </Stack>
      {error ? (
        <Text fontSize="12px" color="danger">
          {error}
        </Text>
      ) : (
        <Text fontSize="12px" color="ink.faint" display={{ base: 'none', md: 'block' }}>
          {form.references ? `${REFERENCE_HINT} ` : ''}
          Paste a whole .env into the name to import it all at once.
        </Text>
      )}
    </VStack>
  )
}
