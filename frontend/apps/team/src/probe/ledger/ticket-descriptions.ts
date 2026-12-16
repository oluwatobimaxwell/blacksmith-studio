/** What each of Sprint 7's open tickets asks for, as the plan wrote it: what the client or Amara's team
 *  gets, and how to tell it works. Product words only. */
export const TICKET_DESCRIPTIONS: Record<number, string> = {
  101: [
    'Clients who have not paid get reminded without anyone at Ledger writing to them.',
    '',
    '## What it does',
    '- Each client has a reminder schedule: three days before the due date, on the day, and a week after. Each one can be turned off on its own.',
    '- A reminder carries the amount due and a link that pays the invoice.',
    '- Nothing is sent for an invoice that is paid, void, or a draft.',
    '',
    '## Done when',
    '- An unpaid invoice due in three days gets one reminder, and only one, even if the job runs twice.',
    '- Paying from the link in a reminder marks the invoice paid.',
  ].join('\n'),
  102: [
    'A client can pay any invoice by card from a link, without an account.',
    '',
    '## Done when',
    '- The link opens a page with the invoice and a card form, and paying marks the invoice paid.',
    '- Paying twice from the same link charges once.',
    '- A link for a paid or void invoice says so instead of asking for a card.',
  ].join('\n'),
  103: [
    'Payments that arrive in the bank mark their invoices paid, so nobody matches them by hand.',
    '',
    '## Done when',
    '- A payment whose reference names an invoice marks that invoice paid.',
    '- A payment that matches no invoice, or more than one, waits in a list for someone to match.',
  ].join('\n'),
  104: [
    'Some clients agreed to a late fee in their contract. Ledger adds it to their overdue invoices on its own.',
    '',
    '## Done when',
    '- A client can have a late fee: a fixed amount or a percentage, after a number of days late.',
    '- The fee is added once, as its own line, and the client sees it on the invoice and in the next reminder.',
  ].join('\n'),
  105: "An invoice's PDF shows the client's logo at the top, in its own shape, so it looks like the client's own paperwork.",
  106: [
    'One page lists every overdue invoice, oldest first, with how late each one is and a button to remind the client.',
    '',
    '## Done when',
    '- The total overdue, the number of invoices and the average days late sit at the top.',
    '- It reads well on a phone.',
  ].join('\n'),
  107: 'A client can pay part of an invoice. Each payment shows on it, and the invoice is paid once they add up to its total.',
  110: 'A payment webhook that failed is tried again, a few times, before anyone is told.',
}
