const ID = /\(([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\)/i

/** The artifact a write's answer names by its id, "Added Booking rules (<id>) to Docs."; '' when it names none. */
export function artifactIdIn(answer: string): string {
  return ID.exec(answer)?.[1] ?? ''
}
