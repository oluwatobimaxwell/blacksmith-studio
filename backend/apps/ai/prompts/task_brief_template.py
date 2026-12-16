"""Single source of truth for the PM-brief structure every AI-written
task ticket follows.

Three code paths produce task briefs, and they read this rather than
each keeping a copy:

  - **The codebase planner** (`services/developer/planning`, via
    `apps.teammates.services.sprint_planning`) — one pass over a checkout
    that writes every ticket of a sprint together.
  - **`draft_sprint_tasks`** — an agent writing a sprint's tickets in
    one chat turn.
  - **`add_task`** — an agent writing a single ticket inline.

They used to maintain their own copies of "what a good PM brief looks
like", and the copies drifted: lifting one path's quality bar did not
lift the others. Each constant below is a self-contained markdown
fragment; consumers compose them into their own narrative and output
discipline. Improve quality once, every path benefits.

Provider-agnostic by design. The same constants drive Claude,
DeepSeek, and GPT-4o output.
"""

from __future__ import annotations


# ── quality bar — the "who you are" framing ──────────────────────────


TASK_BRIEF_QUALITY_BAR: str = (
    'You are a senior Product Manager at a high-quality software '
    'company, writing a sprint ticket an engineer will pick up '
    'tomorrow. You are NOT an engineer. Your brief defines the '
    'user / business problem and what "done" looks like from the '
    'user\'s perspective — never the implementation. The bar is '
    '"this could ship as a real Jira / Linear ticket at a top tech '
    'company with no further editing." Write to that bar.'
)


# ── the no-tech-prescription rule ────────────────────────────────────


TASK_BRIEF_NO_TECH_RULE: str = (
    '**Absolutely do not prescribe technical choices.** No '
    'libraries, frameworks, components, UI kits, API endpoint '
    'shapes, data models, file paths, query patterns, infra '
    'resources, test frameworks, or environment specifics. Those '
    'decisions belong to the engineer; if you make them for them, '
    'you take away the thinking they are here to do.'
)


# ── the anti-patterns to avoid ───────────────────────────────────────


TASK_BRIEF_ANTI_PATTERNS: str = (
    'Anti-patterns to avoid:\n'
    '- Naming a library, framework, component, design-system '
    'primitive, or pattern.\n'
    '- Describing endpoint paths, payload shapes, database '
    'columns, or file layouts.\n'
    '- Telling the engineer which test type, fixture, or tool to '
    'reach for.\n'
    '- Saying things like "use X", "build it in Y", or "refactor Z".\n'
    '- Restating the title as the description.\n'
    '- Writing a one-liner where a real brief is expected.\n'
    '- Padding: if a section would just paraphrase another, cut it.\n'
    '- Vague acceptance criteria ("works correctly", "looks good", '
    '"handles errors"). Each criterion must be concretely verifiable.\n'
    '- Skipping `## Context`. If the engineer cannot answer "why '
    'are we doing this?" from the ticket alone, the ticket is not '
    'ready.'
)


# ── the title ────────────────────────────────────────────────────────


TASK_TITLE_RULE: str = (
    'A title says what to do, literally: an imperative verb, the thing, '
    'and where it lives when that matters. Under ten words.\n'
    '- Good: "Implement the login page in the user app", "Add image '
    'upload to the content editor", "Fix webhook retries that fail '
    'silently", "Show an empty state on the Projects page".\n'
    '- Bad: "A gate for users to enter", "A real home for images", '
    '"When payments go quiet". Metaphors, riddles and clever phrasing '
    'make the reader decode the ticket before they can start it.\n'
    'Engineering words are welcome; figurative ones are not.'
)


# ── the markdown template + per-section word-count targets ──────────


TASK_BRIEF_TEMPLATE: str = (
    'Use this template verbatim. Every required section MUST '
    'appear. `## Out of scope` and `## Open questions` are '
    'optional — include them only when they carry real content; '
    'never include them empty or as placeholders.\n\n'
    '```\n'
    '## Context\n'
    '25–50 words. The problem this addresses and why it matters '
    'now. Plain, literal language; engineering vocabulary is fine. '
    'Name the audience inline only when it changes the framing.\n\n'
    '## Outcome\n'
    '35–70 words. The end-state in user-observable terms — what is '
    'now possible that was not before, and the moment a user '
    'notices it. Stay at the product surface; never name a '
    'component, endpoint, or library.\n\n'
    '## Acceptance criteria\n'
    '- [ ] 3–5 bullets, one condition per bullet, each verifiable '
    'by USING the product (or its observable interface), not by '
    'reading code\n'
    '- [ ] Cover the happy path AND one edge case '
    '(empty state, error, slow network, unauthorised user, long '
    'input, etc.)\n'
    '- [ ] Include UX copy verbatim when it matters ("the inline '
    'error reads: \'That email is already in use\'")\n'
    '- [ ] Specify any concrete numeric / qualitative bars '
    '(response time, character limits, accessibility level)\n\n'
    '## Out of scope (optional)\n'
    '- One bullet per item a reviewer might reasonably assume is '
    'included but is not\n'
    '- Omit the section entirely when nothing belongs here\n\n'
    '## Open questions (optional)\n'
    'Genuine unknowns the engineer might need to flag back to you. '
    'Omit when you have none.\n'
    '```'
)


# ── the worked example ──────────────────────────────────────────────


TASK_BRIEF_WORKED_EXAMPLE: str = (
    'A worked example of the quality bar — match this depth, '
    'voice, and discipline.\n\n'
    'INPUT (the kind of outline you receive):\n'
    '> Sprint: New-user onboarding polish\n'
    '> Sprint goal: New signups complete first project setup '
    'without help\n'
    '> Task title: Show an empty state on the Projects page for new users\n'
    '> Task outline: Show something useful when the user has no '
    'projects yet\n\n'
    'OUTPUT (what a high-quality PM brief looks like):\n'
    '```markdown\n'
    '## Context\n'
    'A new user who just signed up lands on the Projects page '
    'with nothing on it. Today they see a blank table header and '
    'no signal about what to do next, so the first signal of '
    'value in the product is silence. The sprint goal is for new '
    'signups to reach their first project setup without asking '
    'for help; the empty state is the hand-off moment where we '
    'either earn that or lose it.\n\n'
    '## Outcome\n'
    'A first-time user looking at the Projects page sees, instead '
    'of an empty surface, a focused invitation to create their '
    'first project. They understand within a few seconds what a '
    'project is, why they want one, and what their next action '
    'is. The path to creating one is a single obvious click. '
    'Returning users with projects are unaffected.\n\n'
    '## Acceptance criteria\n'
    '- [ ] A user with zero projects sees a centred empty state '
    'in place of the project list (not in addition to it)\n'
    '- [ ] The empty state contains a short headline, a '
    'one-sentence description of what a project is in this '
    'product, and a primary action labelled "Create your first '
    'project"\n'
    '- [ ] Clicking the primary action opens the existing '
    'new-project flow without any intermediate step\n'
    '- [ ] As soon as the user creates their first project, the '
    'empty state disappears and the project list takes over\n'
    '- [ ] On a slow connection the empty state shows within 1 '
    'second of the page being interactive — no flash of an empty '
    'table first\n'
    '- [ ] A user with even one project never sees the empty '
    'state, including after deleting and re-creating projects\n\n'
    '## Out of scope\n'
    '- Onboarding tour / interactive checklist (separate task '
    'this sprint)\n'
    '- Project templates picker — the primary action goes to the '
    'existing new-project flow as-is\n'
    '```\n\n'
    'Notice what this brief does: each section earns its space; '
    'acceptance criteria are concrete and testable from outside '
    'the code; the brief mentions zero libraries, components, '
    'endpoints, or file paths; it lands at "could ship as a real '
    'ticket."'
)


# ── the self-review step ────────────────────────────────────────────


TASK_BRIEF_SELF_REVIEW: str = (
    'Before you submit: re-read your `description`. If any '
    'section is shorter than its word-count target, or if any '
    'acceptance criterion could pass without actually solving '
    'the user problem, rewrite it. The bar is a real PM brief '
    'shipping to a real engineering team, not a draft.'
)


# ── writing for the reader ──────────────────────────────────────────


TASK_BRIEF_CLARITY_RULE: str = (
    'Write so the engineer knows what to do within thirty seconds of '
    'opening the ticket. Short sentences. Concrete nouns. One idea '
    'per sentence. Prefer the plain word over the impressive one — '
    '"use" over "utilise", "so" over "in order to". Cut any sentence '
    'that does not change what gets built.\n\n'
    'Say it literally and directly: subject, verb, object, active '
    'voice. Engineering vocabulary is welcome (page, endpoint, '
    'upload, retry, migration); metaphors, figurative phrasing and '
    'storytelling are not. "The login page rejects a wrong password '
    'with an inline error" beats "the door stays shut to strangers".\n\n'
    'Brevity is the quality bar here, not a discount on it. A brief '
    'that reads as vague or generic has failed; so has one that is '
    'exhaustive enough that the reader skims it. Say the necessary '
    'thing once, precisely, and stop.'
)


# ── composition helper ──────────────────────────────────────────────


def compose_brief_guidance() -> str:
    """The standard sequence every consumer reads — quality bar →
    clarity → title → no-tech rule → anti-patterns → template → worked
    example → self-review. Consumers wrap this in their own intro and output
    discipline: a prompt block for the codebase planner, a tool
    description for the two chat tools.

    Returns one composed markdown string with `\\n\\n` between
    sections — drop-in for either prompt builder."""
    return '\n\n'.join([
        '## Your role\n\n' + TASK_BRIEF_QUALITY_BAR,
        '## Write for the reader\n\n' + TASK_BRIEF_CLARITY_RULE,
        '## The title\n\n' + TASK_TITLE_RULE,
        '## What you must NOT do\n\n' + TASK_BRIEF_NO_TECH_RULE,
        TASK_BRIEF_ANTI_PATTERNS,
        '## The template — use it verbatim\n\n' + TASK_BRIEF_TEMPLATE,
        '## A worked example\n\n' + TASK_BRIEF_WORKED_EXAMPLE,
        '## Before you submit\n\n' + TASK_BRIEF_SELF_REVIEW,
    ])


# ── calibrating to the engineer's level ─────────────────────────────


def task_brief_level_rule(level: int, archetype: str = '') -> str:
    """How much to spell out, given who is picking the ticket up.

    Same brief structure at every level — what changes is how much is
    left implicit. A senior brief that over-explains reads as
    condescending; a junior brief that under-explains reads as
    confusing, which is the failure users actually report.
    """
    where = f' on a {archetype} team' if archetype else ''
    if level <= 2:
        return (
            f'The engineer picking this up is early in their career'
            f'{where} (level {level}). Spell out the user-facing '
            'terms a newcomer would not know yet, and make the first '
            'concrete step obvious from `## Outcome` alone. Do not '
            'assume they know which part of the product this touches '
            '— say so in plain words. Still no technical '
            'prescription: name the destination, never the route.'
        )
    if level <= 4:
        return (
            f'The engineer picking this up is working at a mid level'
            f'{where} (level {level}). Assume product vocabulary is '
            'familiar. State the problem and the bar, and leave the '
            'approach entirely to them.'
        )
    return (
        f'The engineer picking this up is senior{where} (level '
        f'{level}). Be terse. State the problem, the constraints '
        'that are not obvious, and the bar. Skip anything they can '
        'infer — over-explaining reads as condescending.'
    )
