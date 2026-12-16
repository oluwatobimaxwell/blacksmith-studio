export interface StudioPerson {
  name: string
  avatarUrl: string | null
}

/** The people in the studio's chat: the developer who owns the ticket, the
 *  teammate, and the QA engineer, who writes the test cases when asked. */
export interface StudioCast {
  owner: StudioPerson
  teammate: StudioPerson
  qa: StudioPerson
}
