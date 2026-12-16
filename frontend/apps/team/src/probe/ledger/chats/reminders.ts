import { buildTicketChat, type TicketChatSpec } from '../ticket-chat'
import { REMINDERS_FILES } from './reminders-files'
import { REMINDERS_NOTES } from './reminders-notes'

/** LDG-101, mid-turn: Daniel asked for scheduled reminders, and the agent is running the tests. Asked under any id: a
 *  ticket's or a session's. */
export function remindersSpec(taskId: string): TicketChatSpec {
  return {
    taskId,
    owner: 'daniel',
    teammate: 'tunde',
    branch: 'ldg-101',
    others: [
      { owner: 'amara', startedAt: '2026-11-30T14:10:00Z', lastActiveAt: '2026-11-30T14:42:00Z' },
      { owner: 'ines', startedAt: '2026-12-01T16:05:00Z', lastActiveAt: '2026-12-01T16:31:00Z' },
    ],
    files: REMINDERS_FILES,
    codeNotes: REMINDERS_NOTES,
    turns: [
      {
        asked: 'Put the pay link in the reminder email, and say when it was due rather than just "overdue".',
        at: '08:48',
        state: 'succeeded',
        pushed: ['invoices/templates/emails/reminder.txt', 'invoices/admin.py'],
        steps: [
          { line: 'reading `invoices/templates/emails/reminder.txt`' },
          { line: 'searching for `pay_url`' },
          { line: 'editing `invoices/templates/emails/reminder.txt`' },
          { line: 'editing `invoices/admin.py`' },
          {
            kind: 'said',
            line: 'The email now says when the invoice was or is due, and links straight to its payment page. Pushed to `ldg-101`.',
          },
        ],
      },
      {
        asked:
          'Send each reminder on a schedule per client: three days before the due date, on the day, then weekly until it is paid. Use the Celery beat we already run.',
        at: '09:16',
        state: 'running',
        steps: [
          {
            kind: 'said',
            line: 'I will keep the schedule on each client, and have one beat task send whatever is due each morning.',
          },
          { line: 'reading `invoices/models.py`' },
          { line: 'reading `invoices/tasks.py`' },
          { line: 'searching for `beat_schedule`' },
          { line: 'reading `ledger/celery.py`' },
          { line: 'editing `invoices/models.py`' },
          { line: 'writing `invoices/reminders.py`' },
          { line: 'editing `invoices/tasks.py`' },
          { line: 'editing `ledger/celery.py`' },
          { line: 'writing `invoices/tests/test_reminders.py`' },
          { line: 'running `python manage.py makemigrations invoices`', ref: 'call-migrate' },
          {
            kind: 'said',
            line: 'The migration adds `reminder_offsets` to the client, defaulting to three days before, the day itself, and weekly after. Running the tests now.',
          },
          { line: 'running `pytest invoices/tests -q`', ref: 'call-pytest' },
        ],
      },
    ],
    outputs: {
      'call-migrate': [
        "Migrations for 'invoices':",
        '  invoices/migrations/0014_client_reminder_offsets.py',
        '    - Add field reminder_offsets to client',
        '    - Add field last_reminded_at to invoice',
      ].join('\n'),
      'call-pytest': [
        '=================== test session starts ====================',
        'platform linux -- Python 3.12.7, pytest-8.3.3',
        'django: version: 5.1.4, settings: ledger.settings.test',
        'plugins: django-4.9.0, freezegun-0.4.2, celery-1.1.0',
        'collected 46 items',
        '',
        'invoices/tests/test_invoice_model.py ........       [ 17%]',
        'invoices/tests/test_pdf.py ......                   [ 30%]',
        'invoices/tests/test_payments.py ..........          [ 52%]',
        'invoices/tests/test_reminders.py ........',
      ].join('\n'),
    },
  }
}

export const REMINDERS_CHAT = buildTicketChat(remindersSpec('t-101'))
