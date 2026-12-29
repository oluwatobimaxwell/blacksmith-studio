import { Controller, useWatch, useFormState } from 'react-hook-form'
import { Flex, RadioField, TextareaField } from '@blacksmith/ui-kit'
import type { DeleteAccount } from '../hooks/use-delete-account'
import { LeaveReasonsState } from './leave-reasons-state'

/** Why they are leaving: one reason, and words of their own, needed for "Something else". */
export function LeaveReasonStep({ account }: { account: DeleteAccount }) {
  const { control, register } = account.form
  // Subscribed, not read off the form: the form changes these in place, which React does not see.
  const { errors } = useFormState({ control })
  const isOther = useWatch({ control, name: 'reason' }) === 'other'
  return (
    <Flex direction="column" gap="lg">
      {account.reasonsState === 'ready' ? (
        <Controller
          control={control}
          name="reason"
          render={({ field }) => (
            <RadioField
              label="What's the main reason?"
              isRequired
              options={account.reasons}
              value={field.value}
              onChange={field.onChange}
              error={errors.reason?.message}
            />
          )}
        />
      ) : (
        <LeaveReasonsState account={account} />
      )}
      <TextareaField
        label={isOther ? 'Tell us why' : 'Anything else you would like us to know?'}
        isRequired={isOther}
        helper={isOther ? undefined : 'Optional. We read every one.'}
        rows={4}
        maxLength={2000}
        error={errors.details?.message}
        {...register('details')}
      />
    </Flex>
  )
}
