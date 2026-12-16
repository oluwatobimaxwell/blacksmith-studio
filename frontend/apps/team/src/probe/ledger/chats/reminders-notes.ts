import type { CodeNote } from '@blacksmith/api'
import { personBrief, type PersonKey } from '../people'

interface NoteSpec {
  path: string
  lines: [number, number]
  quote: string
  text: string
  by: PersonKey
  state: CodeNote['state']
  at: string
}

function note(spec: NoteSpec, index: number): CodeNote {
  const isMoved = spec.state !== 'open'
  return {
    id: `note-101-${index + 1}`,
    path: spec.path,
    start_line: spec.lines[0],
    end_line: spec.lines[1],
    side: 'new',
    quote: spec.quote,
    text: spec.text,
    author: personBrief(spec.by),
    state: spec.state,
    moved_by: isMoved ? personBrief('daniel') : null,
    moved_at: isMoved ? '2026-12-02T09:12:00Z' : null,
    created_at: spec.at,
    can_move: true,
  }
}

const SPECS: NoteSpec[] = [
  {
    path: 'invoices/reminders.py',
    lines: [29, 30],
    quote: '        weekly = max(offsets)\n        return days > weekly and (days - weekly) % 7 == 0',
    text: 'If every offset is before the due date, `max(offsets)` is negative and the weekly reminders start before the invoice is even due. Count the weeks from the due date at the earliest.',
    by: 'amara',
    state: 'open',
    at: '2026-12-02T09:24:00Z',
  },
  {
    path: 'invoices/models.py',
    lines: [44, 48],
    quote: [
      '    reminder_offsets = ArrayField(',
      '        models.IntegerField(),',
      '        default=default_reminder_offsets,',
      '        help_text="Days from the due date to remind on: -3 is three days before.",',
      '    )',
    ].join('\n'),
    text: 'Validate these on save: no repeats, and nothing more than 60 days either side of the due date.',
    by: 'daniel',
    state: 'open',
    at: '2026-12-02T09:26:00Z',
  },
  {
    path: 'invoices/tasks.py',
    lines: [7, 7],
    quote: 'def send_reminders():',
    text: 'Production beat still calls `remind_overdue`. Keep it as an alias for one release so nothing is missed during the deploy.',
    by: 'daniel',
    state: 'addressed',
    at: '2026-12-02T08:58:00Z',
  },
  {
    path: 'invoices/reminders.py',
    lines: [19, 19],
    quote: '            Invoice.objects.filter(status=Invoice.Status.SENT)',
    text: 'Partially paid invoices are `SENT` too, so they get reminders. That is what we want.',
    by: 'amara',
    state: 'resolved',
    at: '2026-12-02T08:55:00Z',
  },
]

/** What Amara and Daniel said on LDG-101's lines: two still open, one the teammate has answered, one settled. */
export const REMINDERS_NOTES: CodeNote[] = SPECS.map(note)
