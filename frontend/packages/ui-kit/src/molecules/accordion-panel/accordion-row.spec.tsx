import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { Accordion } from '@chakra-ui/react'
import { AccordionRow } from './accordion-row'

describe('AccordionRow', () => {
  it('should show its title folded, and what it holds once opened', async () => {
    render(
      <Accordion allowMultiple>
        <AccordionRow title="Prototype pollution" summary="GHSA-85c8">
          The details
        </AccordionRow>
      </Accordion>,
    )

    expect(screen.queryByText('The details')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Prototype pollution/ }))

    expect(screen.getByText('The details')).toBeInTheDocument()
  })
})
