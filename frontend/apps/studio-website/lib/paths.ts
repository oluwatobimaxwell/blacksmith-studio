export enum Path {
  Home = '/',
  SelfHost = '/self-host',
  Blog = '/blog',
  Podcast = '/podcast',
  Dedicated = '/dedicated',
  Why = '/why',
}

/** Sections of the home page, each its own anchor, which the sidebar lists. */
export enum HomeSection {
  Sprints = 'sprints',
  Board = 'board',
  Artifacts = 'artifacts',
  Studio = 'studio',
  Tickets = 'tickets',
  Review = 'review',
  Tests = 'tests',
  DesignReview = 'design-review',
  PullRequests = 'pull-requests',
  Codebase = 'codebase',
  Deploys = 'deploys',
  Security = 'security',
  Overview = 'overview',
  Connectors = 'connectors',
  Ways = 'ways',
  SelfHost = 'self-host',
  Questions = 'questions',
  Blog = 'blog',
  EarlyAccess = 'early-access',
}

export function featurePagePath(slug: string): string {
  return `/features/${slug}`
}

export function postPath(slug: string): string {
  return `${Path.Blog}/${slug}`
}

export function episodePath(slug: string): string {
  return `${Path.Podcast}/${slug}`
}

export function homeSectionHref(section: HomeSection): string {
  return `${Path.Home}#${section}`
}
