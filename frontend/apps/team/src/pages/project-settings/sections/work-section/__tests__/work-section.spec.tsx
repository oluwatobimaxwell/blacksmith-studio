import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { Project } from '@blacksmith/api'
import { buildProject } from '@/__tests__/mocks/fixtures'
import { WorkEditor, WorkViewer } from '../components'
import { workFacts } from '../utils'

const project = (over: Partial<Project> = {}) =>
  buildProject({ is_professional: true, allows_ai_teammates: true, ai_teammates_enabled: true, ...over })

describe('WorkEditor', () => {
  it('should show the work switches for the owner to change', () => {
    render(<WorkEditor project={project()} />)

    expect(screen.getByRole('checkbox', { name: /ai agent/i })).toBeChecked()
    expect(screen.queryByText(/set up for learning/i)).toBeNull()
  })

  it('should say plainly why teammates cannot work on a learning project', () => {
    render(<WorkEditor project={project({ is_professional: false, allows_ai_teammates: false })} />)

    expect(screen.getByText('This project was set up for learning')).toBeInTheDocument()
  })
})

describe('WorkViewer', () => {
  it('should show a member the settings without a way to change them', () => {
    render(<WorkViewer project={project({ qa_enabled: true })} />)

    expect(
      screen.getByText('A QA engineer writes test cases when asked, and the ticket closes once they pass'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})

describe('workFacts', () => {
  it('should only describe what teammates decide while teammates can work', () => {
    const off = workFacts(project({ ai_teammates_enabled: false, allows_ai_teammates: false }))

    expect(off.map((fact) => fact.label)).toEqual(['How work runs', 'AI agent'])
    expect(workFacts(project()).map((fact) => fact.label)).toEqual(['How work runs', 'AI agent', 'QA', 'Design review'])
  })

  it('should say whether the project runs in sprints or on Flow', () => {
    expect(workFacts(project({ is_flow: false }))[0]?.value).toMatch(/^In sprints/)
    expect(workFacts(project({ is_flow: true }))[0]?.value).toMatch(/^On Flow/)
  })

  it('should show only how work runs on Flow, whose stages carry the agent, QA and design review', () => {
    const facts = workFacts(project({ is_flow: true, qa_enabled: true, design_review_enabled: true }))

    expect(facts.map((fact) => fact.label)).toEqual(['How work runs'])
  })

  it('should name the test environment while design review is on', () => {
    const facts = workFacts(
      project({ design_review_enabled: true, test_environment_url: 'https://staging.example.com' }),
    )

    expect(facts.at(-1)).toEqual({ label: 'Test environment', value: 'https://staging.example.com' })
  })
})
