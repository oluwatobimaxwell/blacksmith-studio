import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Input } from '../../../atoms/input'
import { NumberInput, NumberInputField } from '../../../atoms/number-input'
import { PinInput, PinInputField } from '../../../atoms/pin-input'
import { Select } from '../../../atoms/select'
import { Textarea } from '../../../atoms/textarea'
import { SearchInput } from '../../../molecules/search-input'
import { Classic, declarations, FOCUS_OUTLINE, token } from './test-utils'

const FIELDS = [
  ['Input', () => <Input aria-label="field" />],
  ['Textarea', () => <Textarea aria-label="field" />],
  [
    'Select',
    () => (
      <Select aria-label="field">
        <option>One</option>
      </Select>
    ),
  ],
  [
    'NumberInput',
    () => (
      <NumberInput>
        <NumberInputField aria-label="field" />
      </NumberInput>
    ),
  ],
  [
    'PinInput',
    () => (
      <PinInput>
        <PinInputField aria-label="field" />
      </PinInput>
    ),
  ],
  ['SearchInput', () => <SearchInput aria-label="field" />],
] as const

const field = (state = '') => declarations(screen.getByLabelText('field'), state)

describe.each(FIELDS)('forge %s', (_, ui) => {
  it('should sit on paper inside a subtle line, at the md radius', () => {
    render(ui())
    expect(field()).toMatchObject({
      background: token('colors', 'surface.paper'),
      'border-color': token('colors', 'border.subtle'),
      'border-radius': token('radii', 'md'),
    })
  })

  it('should firm the line to border on hover', () => {
    render(ui())
    expect(field(':hover')['border-color']).toBe(token('colors', 'border'))
  })

  it('should draw the focus outline on focus', () => {
    render(ui())
    expect(field(':focus-visible')).toMatchObject(FOCUS_OUTLINE)
  })
})

describe('classic fields', () => {
  it('should keep the small radius and the border line', () => {
    render(
      <Classic>
        <Input aria-label="field" />
      </Classic>,
    )
    expect(field()).toMatchObject({
      'border-radius': token('radii', 'sm'),
      'border-color': token('colors', 'border'),
    })
  })
})
