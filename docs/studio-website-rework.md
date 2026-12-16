# Studio website rework

**Status:** plan, nothing started · **Site:** `frontend/apps/studio-website` · **Pictures:** `docs/studio-website-screenshots.md`

The site was written and shot on 2026-12-03. Since then the team app has had 111 changes. The biggest one is to the product's story, and the site still tells the old one.

## What changed in the app

| Then (what the site says) | Now (the app) |
|---|---|
| Named AI teammates, one per ticket: Adaeze writes the sprint, Tunde builds, Lars reviews, Farah tests, Yusuf deploys, Aleks fixes threats | One studio agent works every chat. The code reviewer is "the reviewer", with a mark of its own. No team page, no teammate picker |
| "Every ticket gets its own engineer": a studio per ticket | Work happens in a codebase chat. A chat works many tickets, and the old ticket studio address redirects into one |
| A ticket in review starts the review | A review starts when someone asks: Request a review on the ticket page, Re-review on a pull request, or the agent |
| An agent strip down the side of each page | A plain chat with the agent beside every page, opened from a floating Ask pill. The writing pages use it too |
| The studio: chat, changes, tests, design | Studio tabs: Tickets (the whole sprint, backlog and board), Artifacts, Code, Changes, Test cases, Reviews, Security, Previews, Infrastructures, Go live |
| — | New: native questions and /plan mode, prompt suggestions (Tab), file mentions (`\`), the composer's More tray, ChatCard cards, the animated agent mark, log lines handed to a chat, board cards dragged onto the composer, chat details listing the chat's work, browser notifications |
| Sprint head in a card, board/list as tabs, "All / Mine" | Plain sprint head, board and list as two icons, the member filter pill |

## Plan

### 1. Decide the story (blocks everything)
- Personas: decided, **drop** the AI teammates' names and faces: the app shows one agent. The Ledger people (Amara, Daniel, Sofia, Kenji, Ines) stay as the humans.
- The positioning line "AI teammates paired with each person" becomes "everyone on the team works with the studio agent, in chats of their own, on the same sprint". The many-people advantage stays; only the AI half changes.

### 2. Copy and pages
- **Removed (done):** `/teammates`, which now redirects home, the "AI agents" nav item, the home team section, `TeammateCarousel`, `TeammateChip`/`Faces`/`Avatar`, `data/teammates/`, and the persona badge on media frames (`media-frame.tsx`).
- **New feature page: The studio (done).** The centerpiece: a codebase chat with its tabs. Tickets moves under it ("A chat works many tickets").
- **New feature page: Artifacts (done).** Plans and specs the agent writes and reads.
- **Rewrite (done):** every feature page that names a persona (sprints, tickets, code review, tests, pull requests, codebase, security, deploys, connectors), the home suggestions, and `/why` (its context diagram and parts).
- **Code review page (done):** "Request a review", and "the reviewer" in place of Lars.
- **Blog (done):** `how-a-ticket-finds-its-teammate` is unlisted: it keeps its address, out of the lists, the sitemap and search. `keys-never-reach-the-teammate` and the intro post say what the studio does now. Their read-alouds and scripts are removed until they are recorded again.

### 3. Probe refresh (before any capture)
- Done: the probe runs today's app with one agent, and every still and all twelve videos load at today's addresses.
- Done: the webhooks chat (`session-webhooks`) has a ticket, artifacts, a change to staging, log lines and threats, for the Studio page. Ledger has five artifacts of its own, for the Artifacts page.

### 4. Screenshots (light and dark, as before)
- **Drop:** 10 ticket people, 11a working styles (check that it still exists), 15 review stage with Lars, 31 Yusuf's DevOps panel, 42 team, 43 teammate picker.
- **Retake** (the UI moved on): 01–06 (sprint head, member filter, board icons, the Ask pill beside the backlog), 07–09 (ChatCard, composer tray), 12–14 (Changes, Reviews as a table), 16–17 (test cases card and drawer), 19–20 (Reviews tab), 21–23, 24 (studio with tabs, the sidebar's Chat and Code), 34 (threats in the Security tab), 35, 44.
- **Check, probably keep:** 25–30, 32–33, 36–41, 45.
- **New:**
  - the studio with its tab bar
  - the Tickets tab managing a sprint
  - the Artifacts tab, with the writing card in the chat
  - the Infrastructures tab
  - a native question card and a /plan card
  - a prompt suggestion in the composer
  - the chat details listing what the chat worked on
  - Request a review on a ticket
  - log lines picked and handed to a chat

### 5. Videos
- **Retake:** v01 (Tunde becomes the agent, in a codebase chat), v04, v09 and v11 (threats dragged onto the chat in the Security tab, not onto Aleks), v10 (the agent writes tickets into the plan from the side chat).
- **Check:** v02, v03, v05–v08, v12.
- **New:** a board card dragged onto the composer; log lines handed to a chat and fixed; Request a review, the reviewer reading live, notes back.

### 6. Site fixes found on the way
- **Done:** every video shows its first frame until it plays (`npm run videos:posters`), and loads only once it is nearly on the screen.
- **Done:** the PNG masters are out of `public/`, in `captures/`, which git ignores.

### 7. Order
1 → 3 → 2 and 4 side by side, page by page → 5 → 6 → update `docs/studio-website-screenshots.md` → one PR.
