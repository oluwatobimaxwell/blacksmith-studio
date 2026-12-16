/** Every recording taken from the app, by the name of its files in public/videos. Each is a pair, light and dark; the
 *  site is dark and plays the dark one. */
export enum Video {
  TicketTurn = 'v01-ticket-turn',
  DesignWidths = 'v02-design-widths',
  SecurityScan = 'v03-security-scan',
  CodebaseChat = 'v04-codebase-chat',
  SentryCall = 'v05-sentry-call',
  DeployLive = 'v06-deploy-live',
  BranchDeploy = 'v07-branch-deploy',
  DeployLog = 'v08-deploy-log',
  SecurityFix = 'v09-security-fix',
  SprintTickets = 'v10-sprint-tickets',
  SecurityScanFix = 'v11-security-scan-fix',
  DesignPickNote = 'v12-design-pick-note',
  DeployFix = 'v13-deploy-fix',
}
