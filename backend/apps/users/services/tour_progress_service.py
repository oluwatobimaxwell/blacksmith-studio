"""`TourProgressService` — the only writer of a person's tour progress.

Thin on purpose. The interesting part of a guided tour is the steps
and where they point, and that is client-side data; this end only has
to remember who has seen what, for anybody, for any tour, without
knowing what a tour is.

Which is why nothing here validates the key against a list. A tour
ships as an array of steps in a bundle, and a server that has to be
taught each new key first is a server that refuses progress for a
tour already on somebody's screen.
"""

from __future__ import annotations

from django.utils import timezone

from apps.users.models import UserTourProgress

__all__ = ['TourProgressService']


class TourProgressService:
    #: The two ways a tour stops. Anything else means part-way.
    FINISHED = 'finished'
    SKIPPED = 'skipped'

    def for_user(self, user) -> list[UserTourProgress]:
        """Every tour this person has touched. One request on boot, so
        a client can decide what to start without asking per tour."""
        return list(UserTourProgress.objects.filter(user=user))

    def record(
        self,
        *,
        user,
        tour_key: str,
        step_index: int,
        ending: str = '',
    ) -> UserTourProgress:
        """Write where they are, and how it ended if it has.

        An upsert keyed on (user, tour_key), because the client writes
        on every step and a tour replayed from Help writes over the row
        it wrote last time rather than starting a second one.

        `ending` is the whole state rather than two flags: a write that
        says `finished` and a write that says nothing are different
        things, and two independent booleans made "not finished" a
        thing a caller could accidentally assert.
        """
        now = timezone.now()
        row, _ = UserTourProgress.objects.update_or_create(
            user=user,
            tour_key=tour_key,
            defaults={
                'step_index': step_index,
                'finished_at': now if ending == self.FINISHED else None,
                'skipped_at': now if ending == self.SKIPPED else None,
            },
        )
        return row

    def reset(self, *, user, tour_key: str) -> None:
        """Forget it, so the tour runs again from the top.

        What "Take the tour" in Help does. A row deleted rather than
        rewound, because "never seen it" and "seen it and started
        again" should look the same to whatever reads this next.
        """
        UserTourProgress.objects.filter(
            user=user, tour_key=tour_key,
        ).delete()
