import {
  CalendarRange,
  FileText,
  GitCompare,
  GitPullRequest,
  FlaskConical,
  LayoutDashboard,
  MessagesSquare,
  Palette,
  PanelsTopLeft,
  Plug,
  Rocket,
  ShieldCheck,
  SquareKanban,
  Ticket,
} from 'lucide-react'
import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { Feature } from './feature'
import { FeatureGroup } from './feature-groups'

export const FEATURES: [Feature, ...Feature[]] = [
  {
    section: HomeSection.Sprints,
    group: FeatureGroup.Plan,
    label: 'Sprints',
    icon: CalendarRange,
    title: 'Plan the sprint together, and see where it stands.',
    lede: 'Write the sprint with the agent beside you: its goal, a short brief, and its tickets in order. Once it runs, it opens on where it stands: time and work done, where each ticket is, what needs attention and who is on what.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: "A running sprint's overview: its pace, where the work is, what needs attention and who is on what.",
        shot: Shot.SprintOverview,
      },
      wallpaper: Wallpaper.Violet,
    },
    line: ['Every ticket then has a person, on the ', sectionLinkTo(HomeSection.Board, 'sprint board'), '.'],
    isInHero: true,
  },
  {
    section: HomeSection.Board,
    group: FeatureGroup.Plan,
    label: 'Board',
    icon: SquareKanban,
    title: 'See who is on what.',
    lede: 'The sprint board shows every ticket, whose it is and where it stands. Filter to your own, set a ticket aside, and see what needs you next.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: 'The sprint board mid-sprint: tickets in every column, each with its person.',
        shot: Shot.SprintBoard,
      },
      wallpaper: Wallpaper.Steel,
    },
    line: ['Open any ticket to watch the ', sectionLinkTo(HomeSection.Tickets, 'agent at work'), '.'],
    isInHero: true,
  },
  {
    section: HomeSection.Artifacts,
    group: FeatureGroup.Plan,
    label: 'Artifacts',
    icon: FileText,
    title: 'Keep what the work goes by.',
    lede: 'Docs, pages and whiteboards, kept with the project. Write one yourself or ask the agent, comment on it together, and hand any of them to a chat.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: "A doc open beside the chat, with a comment thread and the agent's suggested change marked in the text.",
        shot: Shot.ArtifactComments,
      },
      wallpaper: Wallpaper.Moss,
    },
    line: ['The agent reads them as it works, in ', sectionLinkTo(HomeSection.Studio, 'the studio'), '.'],
  },
  {
    section: HomeSection.Studio,
    group: FeatureGroup.Build,
    label: 'The studio',
    icon: PanelsTopLeft,
    title: 'The whole job, beside one chat.',
    lede: 'Talk to the agent on the left. On the right, open the sprint, the code, the running page or your servers, without leaving the conversation.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: 'A chat with the agent on the left, and the sprint board open in a tab beside it.',
        shot: Shot.StudioTickets,
      },
      wallpaper: Wallpaper.Steel,
    },
    line: [
      'Start from a ',
      sectionLinkTo(HomeSection.Tickets, 'ticket'),
      ', or ',
      sectionLinkTo(HomeSection.Codebase, 'just ask'),
      '.',
    ],
  },
  {
    section: HomeSection.Tickets,
    group: FeatureGroup.Build,
    label: 'Tickets',
    icon: Ticket,
    title: 'Hand any ticket to the agent.',
    lede: 'The agent builds it on a branch and machine of its own. You talk it through in a chat, and follow every command as it runs.',
    picture: {
      media: {
        kind: MediaKind.Video,
        shows: 'The agent working a ticket: the chat, commands running live, and a file it just changed.',
        video: Video.TicketTurn,
      },
      wallpaper: Wallpaper.Ember,
    },
    line: ['When it looks done, ', sectionLinkTo(HomeSection.Review, 'review the change'), ' line by line.'],
    isInHero: true,
  },
  {
    section: HomeSection.Review,
    group: FeatureGroup.Build,
    label: 'Code review',
    icon: GitCompare,
    title: 'Review every line before it merges.',
    lede: 'The ticket shows what changed, file by file, or what one turn of the chat pushed. Comment on lines and the agent fixes them, then ask the reviewer to read the pull request.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: "A ticket's changes, with a review comment under its lines.",
        shot: Shot.CodeComments,
      },
      wallpaper: Wallpaper.Steel,
    },
    line: ['Once the code is right, ', sectionLinkTo(HomeSection.Tests, 'QA tests it'), '.'],
    isInHero: true,
  },
  {
    section: HomeSection.Tests,
    group: FeatureGroup.Build,
    label: 'Tests',
    icon: FlaskConical,
    title: 'Tested before you accept it.',
    lede: "The agent writes the ticket's test cases from its change. You run them, and a case that fails keeps your note and screenshots for the agent to fix from.",
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: "A ticket's test cases: most passed, one failed with a note.",
        shot: Shot.TestCases,
      },
      wallpaper: Wallpaper.Moss,
    },
    line: [
      'A ticket that changes what people see goes to ',
      sectionLinkTo(HomeSection.DesignReview, 'design review'),
      ' next.',
    ],
  },
  {
    section: HomeSection.DesignReview,
    group: FeatureGroup.Build,
    label: 'Design review',
    icon: Palette,
    title: 'See the change running before it merges.',
    lede: "Deploy the ticket's branch to its own environment and look at it in the studio. Pick a part of the page and say what to change, and the agent fixes it.",
    picture: {
      media: {
        kind: MediaKind.Video,
        shows:
          "Design review: a card picked on the branch's live page, a note asking for a chart in its place, and the note kept with the others.",
        video: Video.DesignPickNote,
      },
      wallpaper: Wallpaper.Rose,
    },
    line: ['Approved work moves on to its ', sectionLinkTo(HomeSection.PullRequests, 'pull request'), '.'],
    isInHero: true,
  },
  {
    section: HomeSection.PullRequests,
    group: FeatureGroup.Build,
    label: 'Pull requests',
    icon: GitPullRequest,
    title: 'Nothing merges without a person.',
    lede: 'The agent opens the pull request in your own GitHub when you ask. The ticket shows its checks as they run, and a person merges it once every one has passed.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows:
          "A ticket's page: its next step, and its stages down the side, from the branch to the pull request, the review and QA.",
        shot: Shot.TicketTimeline,
      },
      wallpaper: Wallpaper.Ocean,
    },
    line: ['Merged work can ', sectionLinkTo(HomeSection.Deploys, 'deploy'), ' on every merge.'],
  },
  {
    section: HomeSection.Codebase,
    group: FeatureGroup.Build,
    label: 'Codebase',
    icon: MessagesSquare,
    title: 'Quick changes, no ticket needed.',
    lede: 'Ask the agent to change the code. Every chat gets its own branch and pull request. Read and search the code right beside it.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: 'The codebase studio: a chat with the agent, and the details of its work beside it.',
        shot: Shot.CodebaseStudio,
      },
      wallpaper: Wallpaper.Violet,
    },
    line: ['Bigger work goes into the ', sectionLinkTo(HomeSection.Sprints, 'sprint'), ' instead.'],
  },
  {
    section: HomeSection.Deploys,
    group: FeatureGroup.Ship,
    label: 'Deploys',
    icon: Rocket,
    title: 'Deploy to your own servers.',
    lede: 'Link your servers and give production, staging and feature branches each their own. Deploy from a button or on every merge, and ask the agent when something needs changing.',
    picture: {
      media: {
        kind: MediaKind.Video,
        shows: 'Infrastructures: production, staging and a feature branch, with a deploy going green.',
        video: Video.DeployLive,
      },
      wallpaper: Wallpaper.Ocean,
    },
    line: ['Every environment is also watched by the ', sectionLinkTo(HomeSection.Security, 'security center'), '.'],
    isInHero: true,
  },
  {
    section: HomeSection.Security,
    group: FeatureGroup.Ship,
    label: 'Security',
    icon: ShieldCheck,
    title: 'Find security problems before anyone else does.',
    lede: 'The security center keeps scanning your code, packages, secrets and running environments, and puts every finding in one list. Hand one to the agent to fix.',
    picture: {
      media: {
        kind: MediaKind.Video,
        shows:
          'The security center scanning, then two threats it found dragged onto a chat, where the agent fixes them and opens a pull request.',
        video: Video.SecurityScanFix,
      },
      wallpaper: Wallpaper.Moss,
    },
    line: ['A finding that needs more work becomes a ticket on the ', sectionLinkTo(HomeSection.Board, 'board'), '.'],
    isInHero: true,
  },
  {
    section: HomeSection.Overview,
    group: FeatureGroup.Workspace,
    label: 'Overview',
    icon: LayoutDashboard,
    title: 'Know where everything stands.',
    lede: 'Each project opens on what changed since you last looked, what needs you today, the pull requests waiting and every environment.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: "A project's overview: since you last looked, today, pull requests and environments.",
        shot: Shot.ProjectOverview,
      },
      wallpaper: Wallpaper.Ember,
    },
    line: ['Anything waiting on you opens in its ', sectionLinkTo(HomeSection.Tickets, 'ticket'), '.'],
  },
  {
    section: HomeSection.Connectors,
    group: FeatureGroup.Workspace,
    label: 'Connectors',
    icon: Plug,
    title: 'Connect the tools you already use.',
    lede: 'Link Linear, Sentry, Notion or your own MCP servers once for the workspace, and the agent uses them in the middle of a conversation. Where a service signs in, each person signs in as themselves.',
    picture: {
      media: {
        kind: MediaKind.Screenshot,
        shows: "The workspace's connectors, and the agent reading a Sentry issue in a chat.",
        shot: Shot.ProjectConnectors,
      },
      wallpaper: Wallpaper.Rose,
    },
    line: [
      'The agent uses them in any ',
      sectionLinkTo(HomeSection.Tickets, 'ticket'),
      ' or ',
      sectionLinkTo(HomeSection.Codebase, 'codebase chat'),
      '.',
    ],
  },
]

/** The parts the hero's window switches between. */
export const HERO_FEATURES = FEATURES.filter((feature) => feature.isInHero)

export function featureBySection(section: HomeSection): Feature | undefined {
  return FEATURES.find((feature) => feature.section === section)
}
