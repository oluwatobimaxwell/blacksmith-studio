"""Builds the user message for one EM summary call.

The EM's own system prompt supplies the voice and project context; this
builder supplies the task: the developer's raw activity plus the output
contract. The envelope forbids invention — the summary must stay
grounded in the signals shown, the same discipline the live
`record_standup` capture enforced.
"""

from __future__ import annotations

from typing import Any

from apps.standups.services.activity_collector import DeveloperActivity

_ENVELOPE = (
    'Write this developer\'s end-of-day standup from the activity above, '
    'in your voice as their EM. Respond with a single fenced ```json '
    'object and nothing else, shaped exactly as:\n'
    '{"shipped": "...", "blocked": "...", "next_up": "..."}\n'
    '- shipped: one or two sentences on what they moved forward today, '
    'grounded only in the activity shown.\n'
    '- blocked: anything that looks stuck (an opened PR that never '
    'merged, a stalled task); empty string if nothing is evident.\n'
    '- next_up: the natural next step given the momentum; empty string '
    'if there is no honest signal for it.\n'
    'The activity includes what they wrote in task threads and channels. '
    'Read that for substance — decisions reached, questions raised, help '
    'given, blockers surfaced — and fold the meaningful happenings into '
    'the standup. Report WHAT HAPPENED, synthesized: never tally or '
    'narrate the act of commenting (no "left 3 comments", no "Tobi '
    'commented"). '
    'If tasks are "still in flight", treat them as continuity — note the '
    'meaningful one they are carrying in shipped or next_up even if it '
    'did not move today. Any in-flight task at 2 or more days in its '
    'current status is stalling: call it out in blocked. '
    'Do not invent milestones, blockers, or plans the activity does not '
    'support.'
)


class SummaryPromptBuilder:
    def user_message(self, activity: DeveloperActivity) -> list[dict[str, Any]]:
        return [{'type': 'text', 'text': f'{self._activity(activity)}\n\n{_ENVELOPE}'}]

    @staticmethod
    def _activity(activity: DeveloperActivity) -> str:
        lines = [
            f'DEVELOPER: {activity.user.get_full_name() or activity.user.email}',
            f'PROJECT: {activity.project.name}',
            '',
            "TODAY'S ACTIVITY:",
        ]
        if activity.tasks_completed:
            lines.append('Tasks completed:')
            lines += [f'- {t.code} {t.title}'.strip() for t in activity.tasks_completed]
        if activity.prs_merged:
            lines.append('Pull requests merged:')
            lines += [_pr_line(pr) for pr in activity.prs_merged]
        if activity.prs_opened:
            lines.append('Pull requests opened:')
            lines += [_pr_line(pr) for pr in activity.prs_opened]
        if activity.review_comments:
            lines.append(f'Review replies: {activity.review_comments}')
        if activity.task_comment_texts:
            lines.append('')
            lines.append('What they wrote in task threads:')
            lines += [f'- {t}' for t in activity.task_comment_texts]
        if activity.channel_message_texts:
            lines.append('')
            lines.append('What they said in channels / DMs:')
            lines += [f'- {t}' for t in activity.channel_message_texts]
        if activity.in_flight:
            lines.append('')
            lines.append('Still in flight (days in current status):')
            lines += [
                f'- {t.code} {t.title} [{t.status}, {t.days_in_status}d]'.strip()
                for t in activity.in_flight
            ]
        return '\n'.join(lines)


def _pr_line(pr) -> str:
    tail = f' — {pr.task_title}' if pr.task_title else ''
    branch = f' ({pr.branch})' if pr.branch else ''
    return f'- #{pr.number}{branch}{tail}'
