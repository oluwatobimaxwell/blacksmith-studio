import { Text } from '../text'
import { TextField, type TextFieldProps } from '../text-field'
import { useAmountInput } from './use-amount-input'

export interface AmountFieldProps extends Omit<TextFieldProps, 'value' | 'onChange' | 'type' | 'leftIcon'> {
  /** Null when nothing is entered. */
  value: number | null
  onChange: (amount: number | null) => void
  /** Shown before the amount, such as "₦" or "$". */
  symbol?: string
}

/** A money amount, grouped for reading once it is left and plain while it is typed, with its currency's symbol before
 *  it. */
export function AmountField({ value, onChange, symbol, ...field }: AmountFieldProps) {
  const amount = useAmountInput(value, onChange)
  return (
    <TextField
      {...field}
      {...amount}
      inputMode="decimal"
      autoComplete="off"
      leftIcon={
        symbol ? (
          <Text as="span" fontSize="14px" color="ink.muted">
            {symbol}
          </Text>
        ) : undefined
      }
    />
  )
}
