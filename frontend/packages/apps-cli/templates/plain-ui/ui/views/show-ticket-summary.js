/** The project's open tickets, said in the element given. */
export function showTicketSummary(element, summary) {
  element.textContent = `This project has ${summary.open} open tickets.`
}
