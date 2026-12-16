import { Term, type TermEntry } from './term'

export const TERMS: Record<Term, TermEntry> = {
  [Term.LeastPrivilege]: {
    name: 'Least privilege',
    definition:
      'Give every person and every program only the access its job needs, and only for as long as it needs it.',
    href: 'https://en.wikipedia.org/wiki/Principle_of_least_privilege',
    source: 'Wikipedia',
  },
  [Term.ZeroTrust]: {
    name: 'Zero trust',
    definition: 'Trust nothing for being inside the network: check every request, wherever it comes from.',
    href: 'https://csrc.nist.gov/pubs/sp/800/207/final',
    source: 'NIST SP 800-207',
  },
  [Term.SecretsManagement]: {
    name: 'Secrets management',
    definition:
      'Keeping keys, tokens and passwords out of code and machines, handing them out short-lived and scoped, and rotating them.',
    href: 'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html',
    source: 'OWASP',
  },
  [Term.Container]: {
    name: 'Container',
    definition:
      'A program packaged with everything it needs, run apart from the rest of the machine, and thrown away when done.',
    href: 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/',
    source: 'Docker docs',
  },
  [Term.EgressFiltering]: {
    name: 'Egress filtering',
    definition: 'Controlling what is allowed to leave a network, so a machine can only reach the places on its list.',
    href: 'https://en.wikipedia.org/wiki/Egress_filtering',
    source: 'Wikipedia',
  },
  [Term.ProxyServer]: {
    name: 'Proxy server',
    definition: 'A server that passes requests on for others, and can check, change or log them on the way.',
    href: 'https://developer.mozilla.org/en-US/docs/Glossary/Proxy_server',
    source: 'MDN',
  },
  [Term.AccessToken]: {
    name: 'Access token',
    definition:
      'A credential a service accepts in place of a password, usually limited in what it allows and when it expires.',
    href: 'https://oauth.net/2/access-tokens/',
    source: 'OAuth.net',
  },
  [Term.ProtectedBranches]: {
    name: 'Protected branches',
    definition:
      'Rules on a repository that stop pushes, deletions or merges to a branch unless its conditions are met.',
    href: 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches',
    source: 'GitHub docs',
  },
  [Term.Ssrf]: {
    name: 'Server-side request forgery',
    definition:
      'An attack that tricks a server into calling an address of the attacker’s choosing, often one inside a private network.',
    href: 'https://owasp.org/www-community/attacks/Server_Side_Request_Forgery',
    source: 'OWASP',
  },
  [Term.AuditTrail]: {
    name: 'Audit trail',
    definition: 'A record of who did what and when, kept so it can be checked later.',
    href: 'https://en.wikipedia.org/wiki/Audit_trail',
    source: 'Wikipedia',
  },
  [Term.IssueTracking]: {
    name: 'Issue tracking',
    definition:
      'Keeping each piece of work as a ticket, with who owns it and where it stands, so a team can plan and route it.',
    href: 'https://en.wikipedia.org/wiki/Issue_tracking_system',
    source: 'Wikipedia',
  },
  [Term.Sprint]: {
    name: 'Sprint',
    definition: 'A short, fixed stretch of time, often two weeks, in which a team commits to a set of work.',
    href: 'https://scrumguides.org/scrum-guide.html',
    source: 'The Scrum Guide',
  },
  [Term.PullRequest]: {
    name: 'Pull request',
    definition:
      'A proposed change to a repository, shown as a diff for others to discuss and review before it is merged.',
    href: 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests',
    source: 'GitHub docs',
  },
  [Term.CodeReview]: {
    name: 'Code review',
    definition:
      'Someone other than the author reads a change before it merges, to catch mistakes and keep the code healthy.',
    href: 'https://google.github.io/eng-practices/review/',
    source: 'Google engineering practices',
  },
  [Term.SeparationOfDuties]: {
    name: 'Separation of duties',
    definition:
      'No one person both does a piece of work and approves it, so a mistake or misuse needs two people to get through.',
    href: 'https://en.wikipedia.org/wiki/Separation_of_duties',
    source: 'Wikipedia',
  },
  [Term.CodeOwners]: {
    name: 'Code owners',
    definition:
      'A file in a repository that names who is responsible for each part of the code, and so who reviews changes to it.',
    href: 'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners',
    source: 'GitHub docs',
  },
  [Term.SelfHosting]: {
    name: 'Self-hosting',
    definition: 'Running software on servers you control, rather than using someone else’s hosted service.',
    href: 'https://en.wikipedia.org/wiki/Self-hosting_(web_services)',
    source: 'Wikipedia',
  },
  [Term.DockerCompose]: {
    name: 'Docker Compose',
    definition: 'A tool that runs an application made of several containers from one file describing them all.',
    href: 'https://docs.docker.com/compose/',
    source: 'Docker docs',
  },
  [Term.ObjectStorage]: {
    name: 'Object storage',
    definition:
      'Storage that keeps files as objects in buckets, reached over HTTP, as Amazon S3 and the services compatible with it do.',
    href: 'https://en.wikipedia.org/wiki/Object_storage',
    source: 'Wikipedia',
  },
  [Term.Smtp]: {
    name: 'SMTP',
    definition: 'The protocol servers use to send email to one another.',
    href: 'https://en.wikipedia.org/wiki/Simple_Mail_Transfer_Protocol',
    source: 'Wikipedia',
  },
  [Term.Https]: {
    name: 'HTTPS',
    definition:
      'The web’s protocol with encryption, so what passes between a browser and a server cannot be read or changed on the way.',
    href: 'https://developer.mozilla.org/en-US/docs/Glossary/HTTPS',
    source: 'MDN',
  },
  [Term.SemanticVersioning]: {
    name: 'Semantic versioning',
    definition: 'Numbering releases as major.minor.patch, so the number says whether an upgrade can break things.',
    href: 'https://semver.org/',
    source: 'semver.org',
  },
  [Term.HealthCheck]: {
    name: 'Health check',
    definition: 'An endpoint or page that reports whether a service and what it depends on are working.',
    href: 'https://microservices.io/patterns/observability/health-check-api.html',
    source: 'microservices.io',
  },
  [Term.Backup]: {
    name: 'Backup',
    definition: 'A copy of data kept somewhere else, so it can be restored after a loss.',
    href: 'https://en.wikipedia.org/wiki/Backup',
    source: 'Wikipedia',
  },
  [Term.Sandbox]: {
    name: 'Sandbox',
    definition:
      'A closed space where untrusted code runs, kept apart from everything else on the machine, so what it does stays inside.',
    href: 'https://en.wikipedia.org/wiki/Sandbox_(computer_security)',
    source: 'Wikipedia',
  },
  [Term.ColdStart]: {
    name: 'Cold start',
    definition:
      'The delay when something starts from nothing: every download and setup step it needs before it can do useful work.',
    href: 'https://en.wikipedia.org/wiki/Cold_start_(computing)',
    source: 'Wikipedia',
  },
  [Term.DockerVolume]: {
    name: 'Docker volume',
    definition:
      'Storage that Docker keeps apart from any one container, so its files outlive the container that wrote them.',
    href: 'https://docs.docker.com/engine/storage/volumes/',
    source: 'Docker docs',
  },
  [Term.CheckpointRestore]: {
    name: 'Checkpoint and restore',
    definition:
      'Saving a running program’s whole state, memory included, so it can be started again later exactly where it stopped.',
    href: 'https://gvisor.dev/docs/user_guide/checkpoint_restore/',
    source: 'gVisor docs',
  },
  [Term.AuthenticatedEncryption]: {
    name: 'Authenticated encryption',
    definition:
      'Encryption that also proves the data was not changed: a file that was tampered with fails to open instead of opening wrong.',
    href: 'https://en.wikipedia.org/wiki/Authenticated_encryption',
    source: 'Wikipedia',
  },
  [Term.PresignedUrl]: {
    name: 'Presigned URL',
    definition:
      'A link that allows one upload or download of one file in a bucket, for a few minutes, without handing over the bucket’s keys.',
    href: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html',
    source: 'Amazon S3 docs',
  },
}
