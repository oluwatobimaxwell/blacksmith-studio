/** An idea from the wider industry that a post leans on, for a reader who wants to learn it properly. */
export enum Term {
  LeastPrivilege = 'least-privilege',
  ZeroTrust = 'zero-trust',
  SecretsManagement = 'secrets-management',
  Container = 'container',
  EgressFiltering = 'egress-filtering',
  ProxyServer = 'proxy-server',
  AccessToken = 'access-token',
  ProtectedBranches = 'protected-branches',
  Ssrf = 'ssrf',
  AuditTrail = 'audit-trail',
  IssueTracking = 'issue-tracking',
  Sprint = 'sprint',
  PullRequest = 'pull-request',
  CodeReview = 'code-review',
  SeparationOfDuties = 'separation-of-duties',
  CodeOwners = 'code-owners',
  SelfHosting = 'self-hosting',
  DockerCompose = 'docker-compose',
  ObjectStorage = 'object-storage',
  Smtp = 'smtp',
  Https = 'https',
  SemanticVersioning = 'semantic-versioning',
  HealthCheck = 'health-check',
  Backup = 'backup',
  Sandbox = 'sandbox',
  ColdStart = 'cold-start',
  DockerVolume = 'docker-volume',
  CheckpointRestore = 'checkpoint-restore',
  AuthenticatedEncryption = 'authenticated-encryption',
  PresignedUrl = 'presigned-url',
}

export interface TermEntry {
  name: string
  /** What it means, in a sentence or two of plain words. */
  definition: string
  /** Where to read about it properly. */
  href: string
  source: string
}
