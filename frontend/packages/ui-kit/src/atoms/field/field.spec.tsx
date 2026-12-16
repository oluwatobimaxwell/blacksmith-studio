import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Input } from '../input'
import { Field } from './field'

describe('Field', () => {
  it('should render the label above the child input', () => {
    render(
      <Field label="Email">
        <Input placeholder="x" />
      </Field>,
    )
    expect(screen.getByText('Email')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('x')).toBeInTheDocument()
  })

  it('should show helper text when no error is set', () => {
    render(
      <Field label="L" helper="Helper copy">
        <Input />
      </Field>,
    )
    expect(screen.getByText('Helper copy')).toBeInTheDocument()
  })

  it('should show error text and hide helper when error is set', () => {
    render(
      <Field label="L" helper="Helper" error="Bad value">
        <Input />
      </Field>,
    )
    expect(screen.getByText('Bad value')).toBeInTheDocument()
    expect(screen.queryByText('Helper')).not.toBeInTheDocument()
  })

  it('should mark field as required when isRequired is set', () => {
    const { container } = render(
      <Field label="Email" isRequired>
        <Input />
      </Field>,
    )
    expect(container.querySelector('.chakra-form__required-indicator')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Field label="L" helper="H">
        <Input placeholder="snap" />
      </Field>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
