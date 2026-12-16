import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { DesignFrameRefused } from '../components/view/design-frame-refused'
import { frameAllowPrompt } from '../utils/frame-ancestors'

describe('DesignFrameRefused', () => {
  it('should give the code that lets this studio frame the site, for the setup the site runs on', async () => {
    render(<DesignFrameRefused address="https://staging.example.com/" />)
    const policy = `frame-ancestors 'self' ${window.location.origin}`

    expect(
      screen.getByText((text) => text.includes(`add_header Content-Security-Policy "${policy}" always;`)),
    ).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: "The site's server" }), 'caddy')
    expect(screen.getByText((text) => text.includes('-X-Frame-Options') && text.includes(policy))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy the code' })).toBeInTheDocument()
  })

  it('should open the site in a tab meanwhile', () => {
    render(<DesignFrameRefused address="https://staging.example.com/" />)

    expect(screen.getByRole('link', { name: /Open in a new tab/ })).toHaveAttribute(
      'href',
      'https://staging.example.com/',
    )
  })

  it('should offer a prompt that has a coding agent make the change in the server, not the HTML', () => {
    render(<DesignFrameRefused address="https://staging.example.com/" />)
    const prompt = frameAllowPrompt('https://team.example.com', 'https://staging.example.com/')

    expect(screen.getByRole('button', { name: 'Copy a prompt for your coding agent' })).toBeInTheDocument()
    expect(prompt).toContain("Content-Security-Policy: frame-ancestors 'self' https://team.example.com")
    expect(prompt).toContain('Stop sending the X-Frame-Options header')
    expect(prompt).toContain('does not work: browsers ignore frame-ancestors there')
    expect(prompt).toContain('what has to be deployed')
    expect(prompt).toContain('After the deploy, this checks it:\ncurl -sI https://staging.example.com/')
  })
})
