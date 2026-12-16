/** A link's address when it is one a board may open (web or mail), else none, so words cannot carry a script. */
export const safeLink = (address: string | undefined) =>
  address && /^(https?:|mailto:)/i.test(address) ? address : undefined
