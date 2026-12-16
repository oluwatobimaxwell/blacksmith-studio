import { Slider, SliderFilledTrack, SliderThumb, SliderTrack, type SliderProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Field } from '../field'

export interface SliderFieldProps extends Omit<SliderProps, 'isInvalid' | 'children'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  isRequired?: boolean
}

export function SliderField({ label, helper, error, isRequired, isDisabled, ...sliderProps }: SliderFieldProps) {
  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <Slider {...sliderProps}>
        <SliderTrack>
          <SliderFilledTrack />
        </SliderTrack>
        <SliderThumb />
      </Slider>
    </Field>
  )
}
