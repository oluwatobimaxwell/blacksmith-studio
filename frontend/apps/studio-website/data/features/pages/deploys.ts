import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { FeaturePage } from './feature-page'

export const DEPLOYS_PAGE: FeaturePage = {
  section: HomeSection.Deploys,
  slug: 'deploys',
  description:
    'Deploy production, staging and a preview of every branch to your own servers, from one server running Docker Compose to many running Docker Swarm.',
  next: HomeSection.Security,
  parts: [
    {
      id: 'environments',
      title: 'Production, staging and a preview per branch.',
      body: 'Every project has three kinds of environment. Production deploys when an owner or admin presses Deploy, or on every merge if you choose. Staging deploys every merge into its branch. Feature environments come one per branch, when someone asks for one.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A project's environments: production, staging and two feature branches, each with its last deploy.",
          shot: Shot.Environments,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
    {
      id: 'feature-environments',
      title: 'A preview for every branch.',
      body: "Press Deploy this branch on a ticket, and the branch gets an environment of its own at its own address. Every push redeploys it. Its data starts as a copy of staging's, and it is taken down when the pull request merges or closes.",
      picture: {
        media: {
          kind: MediaKind.Video,
          shows: "Deploy this branch on a ticket: the deploy runs, then the branch's page opens at its own address.",
          video: Video.BranchDeploy,
        },
        wallpaper: Wallpaper.Rose,
      },
      line: [
        'Reviewers check the change running there, in ',
        sectionLinkTo(HomeSection.DesignReview, 'design review'),
        '.',
      ],
    },
    {
      id: 'servers',
      title: 'Your servers, linked with one command.',
      body: 'Run the install command on any Linux server with Docker. The runner it installs opens the connection to the studio itself, so no port is opened for it. Each deploy brings its code as a short-lived archive, and no credential to your repository is kept on the server.',
      points: [
        {
          title: 'One server runs Docker Compose',
          body: 'Your own Compose file, as it is. Each environment is its own Compose project, with an HTTPS address.',
        },
        {
          title: 'Two or more run Docker Swarm',
          body: 'The studio sets up the swarm, promotes three managers and keeps one as the main server. Nobody types a Swarm command.',
        },
        {
          title: 'Hand over the main server',
          body: 'Make another manager the main server whenever you need to, from the infrastructure’s page.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'An infrastructure of three servers: the main server, two managers, and each one’s readings.',
          shot: Shot.Servers,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'targets',
      title: 'Each environment, set up its own way.',
      body: "Production, staging and feature environments each deploy to an infrastructure of their own, and set only what differs from the project's settings.",
      points: [
        {
          title: 'Replicas and resources',
          body: 'Run more copies of a service in production, with CPU and memory limits.',
        },
        {
          title: 'Rolling updates',
          body: 'Across servers, choose how many copies update at once, and roll back when one fails.',
        },
        {
          title: 'Compose files',
          body: 'Use another Compose file for one kind of environment, or lay extra ones over it.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "Production's settings: three replicas of the web service, its limits, and its rolling updates.",
          shot: Shot.EnvironmentSettings,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'variables',
      title: 'Variables that stay secret.',
      body: 'Set a variable once for every environment, for one kind of environment, or for one environment alone, or paste a whole .env file.',
      points: [
        {
          title: 'Sealed secrets',
          body: 'A secret is sealed when it is saved, never shown again, and hidden in every log.',
        },
        {
          title: 'Values that refer',
          body: 'A value can name another variable or the environment, such as {env.variables.API_KEY} or a service’s port.',
        },
        {
          title: 'What it resolves to',
          body: 'Each value shows what it becomes in the environment you are looking at.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "An environment's variables in their layers, one of them referring to a service's port.",
          shot: Shot.Variables,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
    {
      id: 'live',
      title: 'Watch every deploy as it runs.',
      body: "A deploy's log streams while it runs. Once it is up, read the running services' logs, open a terminal in a container, and see each server's CPU, memory and disk.",
      points: [
        { title: 'Every deploy kept', body: 'Its commit, who or what started it, and how it ended.' },
        { title: 'Delivery figures', body: 'How often the project deploys, and how long deploys take.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Video,
          shows: "A deploy's log streaming to the end, then the service's own logs.",
          video: Video.DeployLog,
        },
        wallpaper: Wallpaper.Ember,
      },
    },
    {
      id: 'ask',
      title: 'Highlight what failed. The agent fixes it.',
      body: 'When a deploy fails, pick the lines of its log that say why and send them to the agent. It finds the cause, fixes the code, pushes it and deploys the branch again. To change a variable or an environment, it proposes the change, and nothing changes until you say yes.',
      picture: {
        media: {
          kind: MediaKind.Video,
          shows:
            "A failed deploy's log: the lines that say why are picked and sent to the agent, who fixes the code and deploys the branch again until it is live.",
          video: Video.DeployFix,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
  ],
}
