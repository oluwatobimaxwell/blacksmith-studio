import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { FeaturePage } from './feature-page'

export const TICKETS_PAGE: FeaturePage = {
  section: HomeSection.Tickets,
  slug: 'tickets',
  description:
    'Work tickets with an AI agent in a chat: it works on a branch and machine of its own, asks when the choice is yours, and opens the pull request when you are ready.',
  next: HomeSection.Review,
  parts: [
    {
      id: 'chat',
      title: 'Work a ticket by talking it through.',
      body: "Open a ticket's chat and say what you want. The agent does it on a branch of its own, pushing as it goes. Write while it works, and your message reaches it before its next step.",
      picture: {
        media: {
          kind: MediaKind.Video,
          shows: "A message sent in a chat, the agent's reply, and its steps appearing as it works.",
          video: Video.TicketTurn,
        },
        wallpaper: Wallpaper.Ember,
      },
    },
    {
      id: 'machine',
      title: 'Its own machine, its own branch.',
      body: "Each chat has a machine of its own with its branch checked out. The agent runs commands, edits files and runs the project's tests there.",
      points: [
        {
          title: 'Every command, live',
          body: 'Open a step to read what its command printed, while it is still printing.',
        },
        { title: 'Every edit, as made', body: 'Open an edit to see the change it made to the file at that moment.' },
        {
          title: 'In step with GitHub',
          body: 'The studio shows whether the machine and GitHub hold the same work, and syncs them with one button.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The side panel open on a command's live output, beside the conversation.",
          shot: Shot.CommandOutput,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'questions',
      title: 'It asks when the choice is yours.',
      body: 'When a decision belongs to you, the agent stops and asks, with the options side by side and the one it recommends marked. Pick one, or answer in your own words.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A question card: three options with the code each would mean, one of them recommended.',
          shot: Shot.QuestionCard,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'notes',
      title: 'Point at exactly what you mean.',
      body: 'Attach what you are talking about to your next message, so the agent never has to guess.',
      points: [
        { title: 'Code notes', body: 'A comment on lines of the change, from the code review.' },
        { title: 'Snips', body: 'A part of the running page, dragged out with the mouse.' },
        { title: 'Sketches', body: 'A screenshot with boxes, arrows and labels drawn on it.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A snipped part of the page with an arrow drawn on it, waiting above the message box.',
          shot: Shot.DesignSnip,
        },
        wallpaper: Wallpaper.Rose,
      },
    },
    {
      id: 'many-tickets',
      title: 'Several tickets, one chat.',
      body: 'Tickets that belong together can be worked together. Drag one off the board onto the chat, and it joins the work. The sprint opens in a tab beside the chat, so you can see what is next without leaving.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A chat with the agent, and the sprint board open in a tab beside it.',
          shot: Shot.StudioTickets,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
    {
      id: 'working-style',
      title: 'Work the way you like.',
      body: 'Choose how the agent works with you: build it for you, explain its choices as it goes, or stop at the parts worth deciding yourself. Type / for its skills.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The skills offered after typing / in a chat.',
          shot: Shot.Skills,
        },
        wallpaper: Wallpaper.Ocean,
      },
      line: [
        'It can also use your ',
        sectionLinkTo(HomeSection.Connectors, 'connectors'),
        ' in the middle of a ticket.',
      ],
    },
    {
      id: 'finishing',
      title: 'From chat to merged pull request.',
      body: 'When the work is ready, open its pull request from the studio. Follow the checks as they run, and merge once every one has passed, which closes the ticket.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The ticket's pull request: every check passed, and Merge.",
          shot: Shot.PullRequestCard,
        },
        wallpaper: Wallpaper.Ocean,
      },
      line: [
        'Before it merges, ',
        sectionLinkTo(HomeSection.Review, 'review the code'),
        ' and have ',
        sectionLinkTo(HomeSection.Tests, 'QA test it'),
        '.',
      ],
    },
  ],
}
