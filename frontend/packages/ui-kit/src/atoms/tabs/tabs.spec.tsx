import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Tab, TabList, TabPanel, TabPanels, Tabs } from './tabs'

function Harness({ onChange, defaultIndex = 0 }: { onChange?: (i: number) => void; defaultIndex?: number }) {
  return (
    <Tabs onChange={onChange} defaultIndex={defaultIndex}>
      <TabList>
        <Tab>One</Tab>
        <Tab>Two</Tab>
        <Tab>Three</Tab>
      </TabList>
      <TabPanels>
        <TabPanel>Panel 1</TabPanel>
        <TabPanel>Panel 2</TabPanel>
        <TabPanel>Panel 3</TabPanel>
      </TabPanels>
    </Tabs>
  )
}

describe('Tabs', () => {
  it('should render all tab triggers', () => {
    render(<Harness />)
    expect(screen.getByRole('tab', { name: 'One' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Two' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Three' })).toBeInTheDocument()
  })

  it('should display the panel for the default selected tab', () => {
    render(<Harness defaultIndex={0} />)
    expect(screen.getByText('Panel 1')).toBeVisible()
  })

  it('should switch panels when a tab is clicked', async () => {
    const { user } = render(<Harness />)
    await user.click(screen.getByRole('tab', { name: 'Two' }))
    expect(screen.getByText('Panel 2')).toBeVisible()
  })

  it('should fire onChange with the new index', async () => {
    const onChange = vi.fn()
    const { user } = render(<Harness onChange={onChange} />)
    await user.click(screen.getByRole('tab', { name: 'Three' }))
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it('should match snapshot', () => {
    const { container } = render(<Harness />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
