import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SettingsSectionPage } from './settings-section-page'

describe('SettingsSectionPage', () => {
  it('should show the way back up above the title, the last crumb being the section itself', () => {
    render(
      <SettingsSectionPage
        title="Staging's variables"
        breadcrumbItems={[
          { label: 'Deployments', to: '/deployments' },
          { label: 'Variables', to: '/deployments/variables' },
          { label: 'Staging' },
        ]}
      >
        <p>content</p>
      </SettingsSectionPage>,
    )

    expect(screen.getByRole('link', { name: 'Variables' })).toHaveAttribute('href', '/deployments/variables')
    expect(screen.getByText('Staging')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { name: "Staging's variables" })).toBeInTheDocument()
  })

  it('should show no trail for a section at the top', () => {
    render(<SettingsSectionPage title="Overview">content</SettingsSectionPage>)

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})
