import { describe, expect, it } from 'vitest'
import { render } from '@blacksmith/test-utils'
import { Checkbox } from '../../../atoms/checkbox'
import { Radio } from '../../../atoms/radio'
import { Switch } from '../../../atoms/switch'
import { Classic, declarations, FOCUS_OUTLINE, token } from './test-utils'

const part = (name: string, state = '') => declarations(document.querySelector(name), state)

describe('forge Checkbox', () => {
  it('should fill brand with a brand.contrast tick when checked', () => {
    render(<Checkbox defaultChecked>Tick</Checkbox>)
    expect(part('.chakra-checkbox__control', '[data-checked]')).toMatchObject({
      background: token('colors', 'brand'),
      color: token('colors', 'brand.contrast'),
    })
  })

  it('should draw the tick in brand.contrast, so it stays legible on the green in both modes', () => {
    render(<Checkbox defaultChecked>Tick</Checkbox>)
    expect(part('.chakra-checkbox__control svg').color).toBe(token('colors', 'brand.contrast'))
  })

  it('should draw the focus outline around the box', () => {
    render(<Checkbox>Tick</Checkbox>)
    expect(part('.chakra-checkbox__control', '[data-focus-visible]')).toMatchObject(FOCUS_OUTLINE)
  })

  it('should keep the white tick under classic', () => {
    render(
      <Classic>
        <Checkbox defaultChecked>Tick</Checkbox>
      </Classic>,
    )
    expect(part('.chakra-checkbox__control', '[data-checked]').color).toBe(token('colors', 'white'))
  })
})

describe('forge Radio', () => {
  it('should fill brand with a brand.contrast dot when checked', () => {
    render(
      <Radio isChecked value="a">
        A
      </Radio>,
    )
    expect(part('.chakra-radio__control', '[data-checked]')).toMatchObject({
      background: token('colors', 'brand'),
      color: token('colors', 'brand.contrast'),
    })
  })

  it('should draw the focus outline around the ring', () => {
    render(<Radio value="a">A</Radio>)
    expect(part('.chakra-radio__control', '[data-focus-visible]')).toMatchObject(FOCUS_OUTLINE)
  })
})

describe('forge Switch', () => {
  it('should turn the track brand and the thumb brand.contrast when on', () => {
    render(<Switch defaultChecked aria-label="On" />)
    expect(part('.chakra-switch__track', '[data-checked]').background).toBe(token('colors', 'brand'))
    expect(part('.chakra-switch__thumb', '[data-checked]').background).toBe(token('colors', 'brand.contrast'))
  })

  it('should draw the focus outline around the track', () => {
    render(<Switch aria-label="On" />)
    expect(part('.chakra-switch__track', '[data-focus-visible]')).toMatchObject(FOCUS_OUTLINE)
  })
})
