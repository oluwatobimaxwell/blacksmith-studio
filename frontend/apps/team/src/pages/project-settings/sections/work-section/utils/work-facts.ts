import type { Project } from '@blacksmith/api'
import { deliveryModeOf } from './delivery-mode-of'
import { DELIVERY_MODES } from './delivery-modes'

/** The Work settings as sentences, for someone who can read them but not
 *  change them. The QA row only means something while AI teammates can be
 *  put on tickets, and on Flow only how work runs shows: its stages carry the rest. */
export function workFacts(project: Project): { label: string; value: string }[] {
  const teammates = {
    label: 'AI agent',
    value: project.ai_teammates_enabled
      ? 'Tickets can be handed to an agent to write'
      : 'Off: every ticket is written by a person',
  }
  const runs = {
    label: 'How work runs',
    value: DELIVERY_MODES[deliveryModeOf(project)].now,
  }
  if (project.is_flow) return [runs]
  if (!project.allows_ai_teammates) return [runs, teammates]
  return [
    runs,
    teammates,
    {
      label: 'QA',
      value: project.qa_enabled
        ? 'A QA engineer writes test cases when asked, and the ticket closes once they pass'
        : 'Off: no test cases',
    },
    {
      label: 'Design review',
      value: project.design_review_enabled
        ? 'A person approves how the change looks, after QA, on the tickets that need it'
        : 'Off: no design review',
    },
    ...(project.design_review_enabled
      ? [{ label: 'Test environment', value: project.test_environment_url || 'Not set yet' }]
      : []),
  ]
}
