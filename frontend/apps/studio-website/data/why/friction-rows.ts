/** One way AI work goes, alone in a chat and inside the studio. */
export interface FrictionRow {
  alone: string
  studio: string
}

/** How AI work goes when each person has their own AI, and how it goes in the studio. */
export const FRICTION_ROWS: FrictionRow[] = [
  {
    alone: "Everyone prompts alone, away from the team's work.",
    studio: "The AI works in the team's own sprint and tickets.",
  },
  {
    alone: 'Context is pasted in by hand, every time.',
    studio: 'It reads the codebase, the ticket and the docs itself.',
  },
  {
    alone: 'Code is pasted back out, and nobody reviews it.',
    studio: 'Every change is a pull request, reviewed line by line.',
  },
  {
    alone: "Nobody sees what anyone else's AI did.",
    studio: 'Every change is on its ticket, for the whole team to see.',
  },
  {
    alone: 'It works on one laptop, until it does not.',
    studio: "It is tested, and seen running on the branch's own environment.",
  },
]
