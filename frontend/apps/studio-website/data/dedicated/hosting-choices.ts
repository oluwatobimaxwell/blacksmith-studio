import { HostingChoice } from './hosting-choice'

/** Worded from the team's side, and as the team's email to us reads them. */
export const HOSTING_CHOICES: { value: HostingChoice; label: string }[] = [
  { value: HostingChoice.Blacksmith, label: 'You host it for us' },
  { value: HostingChoice.OwnServer, label: 'On a server we own' },
  { value: HostingChoice.Unsure, label: 'Not sure yet' },
]
