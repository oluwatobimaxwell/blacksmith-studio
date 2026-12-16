"""`BriefingPrompt` — the facts, as the instruction the EM writes the briefing from."""

from __future__ import annotations

from apps.projects.services.project_briefing.facts import BriefingFacts

__all__ = ['BriefingPrompt']


class BriefingPrompt:
    """Plain lines of fact, then how to write: short, specific, and naming tasks by their codes so the page can link
    them."""

    RULES = (
        'Write a briefing for the team opening this project today, as its engineering manager.',
        'Two or three sentences, under 70 words, plain text with no markdown, lists or headings.',
        'Say what shipped, what could still cost the sprint its goal, and the one action that frees the most work.',
        'Name tasks by their codes exactly as given, such as PAY-12. Refer to an environment by its name.',
        'Use only the facts given. Do not invent numbers, people or dates. No em dashes.',
    )

    def message(self, facts: BriefingFacts) -> str:
        return '\n'.join(['Facts:', *self._lines(facts), '', 'How to write it:', *self.RULES])

    @staticmethod
    def _lines(facts: BriefingFacts) -> list[str]:
        lines = [f'- Project: {facts.project_name}', f'- Tasks shipped in the last 7 days: {facts.shipped_this_week}']
        sprint = facts.sprint
        if sprint is None:
            lines.append('- No sprint is running.')
        else:
            pace = 'ahead of' if sprint.ahead_by > 0.5 else 'behind' if sprint.ahead_by < -0.5 else 'on'
            lines.append(
                f'- Sprint {sprint.code} "{sprint.name}", goal: {sprint.goal or "none written"}. '
                f'Day {sprint.day} of {sprint.days_total}; {sprint.done} of {sprint.in_scope} tasks done, '
                f'{sprint.in_review} in review; {pace} an even pace ({sprint.ahead_by:+} tasks).'
            )
        lines += [f'- {task.code} "{task.title}" is blocked, {task.days_blocked} days.' for task in facts.blocked]
        if facts.approved_waiting:
            lines.append(f'- Approved and waiting to be merged: {", ".join(facts.approved_waiting)}.')
        lines += [f'- The newest deploy to {label} failed.' for label in facts.failed_environments]
        if facts.next_sprint:
            lines.append(f'- Next sprint being planned: "{facts.next_sprint}".')
        return lines
