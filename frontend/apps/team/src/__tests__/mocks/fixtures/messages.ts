import type { Message } from '@blacksmith/api'
import { PLAN_ID } from './plans'

export const EM_RUN_ID = 'run-uuid-em'
export const FINALIZE_TOOL_USE_ID = 'toolu_finalize_1'

export function buildAssistantMessage(text: string, overrides: Partial<Message> = {}): Message {
  return {
    id: `msg-assistant-${Math.random().toString(36).slice(2, 8)}`,
    role: 'assistant',
    content_blocks: [{ type: 'text', text }],
    sender_user: null,
    produced_by_run: EM_RUN_ID,
    stop_reason: 'end_turn',
    input_tokens: 0,
    output_tokens: 0,
    created_at: new Date().toISOString(),
    ...overrides,
  } as Message
}

export function buildUserMessage(text: string, overrides: Partial<Message> = {}): Message {
  return {
    id: `msg-user-${Math.random().toString(36).slice(2, 8)}`,
    role: 'user',
    content_blocks: [{ type: 'text', text }],
    sender_user: 1,
    produced_by_run: null,
    stop_reason: '',
    input_tokens: 0,
    output_tokens: 0,
    created_at: new Date().toISOString(),
    ...overrides,
  } as Message
}

export function buildFinalizePlanMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: 'msg-finalize-plan',
    role: 'assistant',
    content_blocks: [
      { type: 'text', text: 'Okay. Here is where I land you.' },
      {
        type: 'tool_use',
        id: FINALIZE_TOOL_USE_ID,
        name: 'finalize_plan',
        input: {
          starting_level: 'L2',
          calibration_text: 'You ship small features cleanly.',
          expected_arc_text: 'In six weeks, expect to own a small service end to end.',
          focus_areas: [
            {
              competency_code: 'C2',
              name: 'System design',
              rationale: 'Sketch first, then code.',
            },
            {
              competency_code: 'C3',
              name: 'Production sense',
              rationale: 'Watch what fails in prod.',
            },
          ],
        },
      },
    ],
    sender_user: null,
    produced_by_run: EM_RUN_ID,
    stop_reason: 'tool_use',
    input_tokens: 0,
    output_tokens: 0,
    created_at: '2026-05-13T00:30:00Z',
    ...overrides,
  } as Message
}

export function buildToolResultMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: 'msg-finalize-result',
    role: 'user',
    content_blocks: [
      {
        type: 'tool_result',
        tool_use_id: FINALIZE_TOOL_USE_ID,
        content: JSON.stringify({
          status: 'finalized',
          plan_id: PLAN_ID,
          starting_level: 'L2',
          version: 1,
        }),
      },
    ],
    sender_user: null,
    produced_by_run: EM_RUN_ID,
    stop_reason: '',
    input_tokens: 0,
    output_tokens: 0,
    created_at: '2026-05-13T00:30:01Z',
    ...overrides,
  } as Message
}

export const openingMessage = buildAssistantMessage('Tobi, hi. I am Adaeze, your engineering manager here.', {
  id: 'msg-opening',
  created_at: '2026-05-13T00:00:00Z',
})
