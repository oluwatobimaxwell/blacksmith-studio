import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Slider, SliderFilledTrack, SliderThumb, SliderTrack } from './slider'

function Harness({
  onChange,
  defaultValue = 50,
  min = 0,
  max = 100,
  ...rest
}: {
  onChange?: (n: number) => void
  defaultValue?: number
  min?: number
  max?: number
} & Record<string, unknown>) {
  return (
    <Slider aria-label="Volume" onChange={onChange} defaultValue={defaultValue} min={min} max={max} {...rest}>
      <SliderTrack>
        <SliderFilledTrack />
      </SliderTrack>
      <SliderThumb />
    </Slider>
  )
}

describe('Slider', () => {
  it('should render with the default value reflected in aria attributes', () => {
    render(<Harness defaultValue={50} />)
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '50')
  })

  it('should respect min and max bounds in aria attributes', () => {
    render(<Harness defaultValue={20} min={10} max={90} />)
    const thumb = screen.getByRole('slider')
    expect(thumb).toHaveAttribute('aria-valuemin', '10')
    expect(thumb).toHaveAttribute('aria-valuemax', '90')
  })

  it('should fire onChange when value moves via keyboard', async () => {
    const onChange = vi.fn()
    const { user } = render(<Harness defaultValue={50} onChange={onChange} />)
    screen.getByRole('slider').focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalled()
  })

  it('should mark slider as disabled when isDisabled is set', () => {
    render(<Harness isDisabled />)
    expect(screen.getByRole('slider')).toHaveAttribute('aria-disabled', 'true')
  })

  it('should match snapshot', () => {
    const { container } = render(<Harness />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
