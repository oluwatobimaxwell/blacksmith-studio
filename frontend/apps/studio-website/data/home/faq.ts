import type { FaqEntry } from './faq-entry'

export const FAQ: FaqEntry[] = [
  {
    question: 'How can we use it?',
    answer:
      'Three ways. In the cloud at app.theblacksmith.studio, open now. Self-hosted, on your own machine or a cloud server of yours, free at launch. Or dedicated: we set it up for you on a server just for your team, yours or ours, for a monthly fee.',
  },
  {
    question: 'Is it free?',
    answer:
      'Self-hosting is: it will be open source, free to use, change and run for your team, and you pay your AI provider directly. The cloud and the dedicated setup are paid, and run by Blacksmith Experience.',
  },
  {
    question: 'What do I need to run it myself?',
    answer:
      'A Linux machine with Docker, 4 vCPU and 8 GB of memory, a DeepSeek key, an S3-compatible bucket, a Firebase project for signing in, an email server and GitHub. A domain is optional. In the cloud you need none of these.',
  },
  {
    question: 'Can anything merge without me?',
    answer: 'No. The agent opens the pull request when you ask, and a person merges it once its checks have passed.',
  },
  {
    question: 'Where does my code live?',
    answer:
      'In your own GitHub, whichever way you run the studio. Self-hosted, the studio itself runs on your machine, with no telemetry and no licence check, and the only things that leave go to accounts of your own.',
  },
]
