import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { KpiStrip, KpiTile } from '..'

describe('KpiStrip', () => {
  it('should render each tile with its label, value and footnote', () => {
    render(
      <KpiStrip>
        <KpiTile label="Tasks shipped" value="27" />
        <KpiTile label="Cycle time" value="1.5d" sub="27 tasks" />
      </KpiStrip>,
    )
    expect(screen.getByText('Tasks shipped')).toBeInTheDocument()
    expect(screen.getByText('27')).toBeInTheDocument()
    expect(screen.getByText('27 tasks')).toBeInTheDocument()
  })
})
