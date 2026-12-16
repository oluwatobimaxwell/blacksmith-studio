import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { FeaturePage } from './feature-page'

export const SECURITY_PAGE: FeaturePage = {
  section: HomeSection.Security,
  slug: 'security',
  description:
    "Scan every project's packages, secrets, configuration and live servers on every push and every night, and hand what is found to an AI agent that fixes it in a pull request.",
  next: HomeSection.Overview,
  parts: [
    {
      id: 'radar',
      title: 'Every part of the project, on one radar.',
      body: "The security center draws the project as a radar: a slice for each folder, one for the code's history and one for each running environment. Every threat is pinned where it was found, and the worse it is, the nearer the centre.",
      picture: {
        media: {
          kind: MediaKind.Video,
          shows:
            'The radar sweeping through a scan, threats appearing in their slices, and one picked to show its details.',
          video: Video.SecurityScan,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
    {
      id: 'checks',
      title: 'Four kinds of check on every scan.',
      body: 'Each check is a well-known open-source scanner, or our own where none fits.',
      points: [
        {
          title: 'Packages',
          body: "OSV-Scanner checks every lockfile's packages against the advisories in OSV.",
        },
        {
          title: 'Secrets',
          body: "Gitleaks looks for keys and passwords in the code's whole history. A finding keeps the file, line and commit, never the value.",
        },
        {
          title: 'Configuration',
          body: 'KICS reads Dockerfiles, Compose files, CI workflows, Kubernetes and Terraform for settings that open a door.',
        },
        {
          title: 'Live servers',
          body: 'Our own checks find database and cache ports open to everyone, privileged containers, the Docker socket mounted, and credentials not marked secret.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A finding opened: a package's advisory, where the package is used, and how serious it is.",
          shot: Shot.SecurityFinding,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'schedule',
      title: 'Scanned on every push, and every night.',
      body: 'A push to the default branch starts a scan, and so does the schedule: every night, once a week, or never. Scan now runs one whenever you want.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The project's security settings: scan on every push, and every night.",
          shot: Shot.SecuritySettings,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
    {
      id: 'safe-scanners',
      title: 'Scanners that are safe to run.',
      body: "Every scanner is built into our image at a fixed version, checked against its release's checksum, and never fetched while a scan runs. A scan reads your code in a sandbox of its own that cannot push, runs only our commands, and is removed when it ends.",
    },
    {
      id: 'findings',
      title: 'One list, and what to do about each.',
      body: 'Every finding stays in one list, worst first, and is the same finding from scan to scan, even when the code around it moves. A finding that no scan sees any more is marked fixed.',
      points: [
        {
          title: 'Fix tickets',
          body: 'Write a ticket for one finding or many, into the sprint running now, saying what to change and how to know it is done.',
        },
        {
          title: 'Mute with a reason',
          body: 'A finding that is not a risk here can be muted with a note, and stays muted on later scans.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The threats list beside the radar, three of them picked, and Write fix ticket.',
          shot: Shot.SecurityThreats,
        },
        wallpaper: Wallpaper.Violet,
      },
      line: ['A fix ticket is worked like any other, on the ', sectionLinkTo(HomeSection.Board, 'sprint board'), '.'],
    },
    {
      id: 'fixing',
      title: 'Hand the threats to the agent.',
      body: 'Drag threats onto a chat. The agent checks each one against your code, fixes the real ones with the smallest change, runs the tests and opens a pull request. A threat that is not real here comes back with a reason to mute it.',
      picture: {
        media: {
          kind: MediaKind.Video,
          shows: 'Threats dragged onto a chat, then the fix being made and its pull request opened.',
          video: Video.SecurityFix,
        },
        wallpaper: Wallpaper.Rose,
      },
      line: ['The fix goes through ', sectionLinkTo(HomeSection.Review, 'code review'), ' like any other change.'],
    },
  ],
}
