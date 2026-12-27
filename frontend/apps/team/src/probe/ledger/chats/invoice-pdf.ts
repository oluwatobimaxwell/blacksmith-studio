import type { QaCase, QaChecklist } from '@blacksmith/api'
import { personBrief } from '../people'
import { buildTicketChat, type TicketChatSpec } from '../ticket-chat'

const QA_RUN = 'run-t-105-3'

interface CaseSpec {
  title: string
  where: string
  steps: string
  expected: string
  why: string
  result: QaCase['result']
  note?: string
  kind?: QaCase['kind']
}

const SQUASHED = {
  id: 'evidence-105-1',
  original_name: 'logo-squashed.png',
  content_type: 'image/svg+xml',
  size: 48_211,
  url: '/probe-evidence/invoice-logo-squashed.svg',
  created_at: '2026-12-02T09:22:00Z',
}

const CASES: CaseSpec[] = [
  {
    title: 'A square logo sits top left at its own size',
    where: 'Invoice PDF, header',
    steps: '1. Upload a 400×400 PNG as the client’s logo.\n2. Download an invoice for that client.',
    expected: 'The logo is 120×120 in the top left, not blurred.',
    why: 'Most clients upload a square mark.',
    result: 'passed',
  },
  {
    title: 'A wide logo keeps its shape',
    where: 'Invoice PDF, header',
    steps: '1. Upload a 1200×300 logo.\n2. Download an invoice for that client.',
    expected: 'The logo is scaled to fit 240 wide, its shape unchanged.',
    why: 'Word marks are wide; squashing them is the first thing a client notices.',
    result: 'failed',
    note: 'The wide logo is squeezed into the square slot, so the text reads as a smudge. Screenshot attached.',
  },
  {
    title: 'An SVG logo prints sharp',
    where: 'Invoice PDF, header',
    steps: '1. Upload an SVG logo.\n2. Download the PDF and zoom to 400%.',
    expected: 'The edges stay sharp at any zoom.',
    why: 'Agencies send vector logos.',
    result: 'passed',
  },
  {
    title: 'No logo leaves no gap',
    where: 'Invoice PDF, header',
    steps: '1. Remove the client’s logo.\n2. Download an invoice.',
    expected: 'The company name moves up into the logo’s place.',
    why: 'Half the clients never upload one.',
    result: 'passed',
  },
  {
    title: 'A 10 MB logo is refused with a reason',
    where: 'Client settings, logo upload',
    steps: '1. Upload a 10 MB PNG.',
    expected: 'It is refused: “Logos can be up to 2 MB.”',
    why: 'Large images make every PDF slow to build.',
    result: 'untested',
  },
  {
    title: 'The logo shows on the reminder email’s PDF too',
    where: 'Reminder email attachment',
    steps: '1. Send a reminder for an invoice of a client with a logo.\n2. Open the attached PDF.',
    expected: 'The same header as the downloaded PDF.',
    why: 'Reminders attach the PDF from a different code path.',
    result: 'untested',
  },
  {
    title: 'Totals still line up on two pages',
    where: 'Invoice PDF, totals',
    steps: '1. Make an invoice with 40 lines.\n2. Download it.',
    expected: 'The header repeats on page two and the total sits at the end.',
    why: 'The taller header pushes lines onto a second page sooner.',
    result: 'untested',
    kind: 'regression',
  },
]

function qaCase(spec: CaseSpec, index: number): QaCase {
  const isMarked = spec.result !== 'untested'
  const evidence = spec.result === 'failed' ? [SQUASHED] : []
  const markedAt = `2026-12-02T09:${String(12 + index * 2).padStart(2, '0')}:00Z`
  return {
    id: `case-105-${index + 1}`,
    run: QA_RUN,
    source: 'agent',
    kind: spec.kind ?? 'ticket',
    position: index + 1,
    title: spec.title,
    where: spec.where,
    steps: spec.steps,
    expected: spec.expected,
    why: spec.why,
    grounds: [],
    ticket_code: null,
    result: spec.result,
    note: spec.note ?? '',
    evidence,
    marks: isMarked
      ? [
          {
            id: `mark-105-${index + 1}`,
            result: spec.result,
            note: spec.note ?? '',
            marked_by: personBrief('ines'),
            marked_by_agent_slug: '',
            cleared_by_round: false,
            evidence,
            created_at: markedAt,
          },
        ]
      : [],
    added_by: null,
    marked_by: isMarked ? personBrief('ines') : null,
    marked_by_agent_slug: '',
    marked_at: isMarked ? markedAt : null,
    created_at: '2026-12-02T08:56:00Z',
  }
}

const cases = CASES.map(qaCase)
const count = (result: QaCase['result']) => cases.filter((each) => each.result === result).length

export const CHECKLIST: QaChecklist = {
  cases,
  total: cases.length,
  passed: count('passed'),
  failed: count('failed'),
  left: count('untested'),
  can_mark: true,
  gates: true,
}

/** LDG-105: the agent put the client's logo on the invoice PDF and wrote the test cases, and Ines is working through them. */
export const INVOICE_PDF_CHAT = buildTicketChat(invoicePdfSpec('t-105'))

/** The chat as asked under any id: a ticket's or a session's. */
export function invoicePdfSpec(taskId: string): TicketChatSpec {
  return {
    taskId,
    owner: 'ines',
    teammate: 'ravi',
    branch: 'ldg-105',
    qa: CHECKLIST,
    pr: {
      number: 211,
      checks: [
        ['lint', 'passed'],
        ['typecheck', 'passed'],
        ['test (3.12)', 'passed'],
        ['frontend tests', 'passed'],
        ['build', 'passed'],
        ['preview', 'passed'],
      ],
    },
    turns: [
      {
        asked:
          'Put the client’s logo at the top of the invoice PDF, and fall back to the company name when there is none.',
        at: '08:30',
        state: 'succeeded',
        steps: [
          { line: 'reading `invoices/pdf/templates/invoice.html`' },
          { line: 'reading `invoices/pdf/render.py`' },
          { line: 'editing `invoices/pdf/templates/invoice.html`' },
          { line: 'editing `invoices/pdf/render.py`' },
          { line: 'editing `clients/forms.py`' },
          { kind: 'said', line: 'The logo is in the header, with the company name in its place when there is none.' },
        ],
      },
      {
        asked: '',
        at: '08:36',
        state: 'succeeded',
        kind: 'pull_request',
        steps: [],
      },
      {
        asked: '',
        at: '08:52',
        state: 'succeeded',
        kind: 'qa',
        agent: 'farah',
        steps: [
          { line: 'reading `invoices/pdf/render.py`' },
          { line: 'reading `clients/forms.py`' },
          { line: 'searching for `logo`' },
          {
            kind: 'said',
            line: 'Seven cases for the logo on the invoice PDF: six on the change itself and one on the page break the taller header could move. Mark each as you go.',
          },
        ],
      },
    ],
  }
}
