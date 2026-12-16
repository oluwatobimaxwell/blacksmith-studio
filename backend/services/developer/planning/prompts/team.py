"""Who the sprint is for, and how work is handed out.

The block that stops a plan being written for a generic apprentice.
Three things change with it: what "done" is worth (a professional
project ships, an apprenticeship teaches), which tickets a person can
take at all, and which of those is the one worth giving them.

The last of those is the reason `becoming` is here. Two engineers at
the same level in the same discipline are not owed the same ticket if
one is working towards a startup senior and the other towards a craft
senior — the first is served by breadth and speed, the second by depth
and rigour, and a planner that cannot tell them apart gives both the
average of the two.
"""

from __future__ import annotations

from services.developer.planning.team import Team

__all__ = ['TeamBlock']


class TeamBlock:
    def __init__(self, team: Team) -> None:
        self._team = team

    def render(self) -> str:
        if not self._team.is_staffed:
            return ''
        return '\n\n'.join([
            'WHO THIS SPRINT IS FOR',
            self._purpose(),
            self._people(),
            self._assignment(),
        ])

    def _purpose(self) -> str:
        if self._team.is_apprenticeship:
            return (
                'This project is somebody\'s training ground. A sprint '
                'that ships and teaches nothing is a wasted fortnight, '
                'so every ticket has to be work the person taking it '
                'grows from — stretched, not drowned.'
            )
        return (
            'This is a working project, not a training ground. Plan '
            'the work that needs doing. Do not manufacture a ticket to '
            'teach somebody something; their time is the product here.'
        )

    def _people(self) -> str:
        one = self._team.solo
        return '\n'.join([
            'The person on it:' if one else 'The people on it:',
            '',
            self._team.render(),
            '',
            'Level 1 is somebody finding their feet; level 5 is '
            'somebody who could lead the work. What they are working '
            'towards is the kind of senior they want to be, not a job '
            'title they hold.',
        ])

    def _assignment(self) -> str:
        first = self._team.members[0]
        lines = [
            'Give every ticket an `assignee`: exactly the text inside '
            f'the brackets above and nothing else — for {first.name} '
            f'that is `{first.handle}`. Not the name, not the brackets, '
            'not a handle of your own. The handle is for that field '
            'only; in the brief and in every ticket, people are called '
            'by their name. Three things decide who gets what, in this '
            'order:',
            '',
            '1. Their role. A ticket outside somebody\'s discipline is '
            'not theirs, however capable they are.',
            '2. Their level. One ticket may reach above it — that is '
            'how anybody moves — but not the whole sprint, and never '
            'the ticket everything else depends on.',
            '3. What they are working towards. Where two people could '
            'take a ticket, it goes to the one it moves closer to the '
            'engineer they are trying to become.',
        ]
        if self._team.solo:
            lines.append(
                '\nOne person takes all of it, so the question is not '
                'who but in what order: earlier tickets have to leave '
                'them able to do the later ones.'
            )
        else:
            lines.append(
                '\nSpread the sprint across them. A plan where one '
                'person holds every ticket is not a team\'s sprint, '
                'and work that has to wait on one person is a sprint '
                'that does not finish.'
            )
        return '\n'.join(lines)
