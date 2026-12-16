"""Who may listen to what.

A stream is a fan-out channel; a subscription is one reader's claim on
one instance of it. The claim has to be checked, and until now that
check lived in three different shapes across three consumers: the
voice consumer looked up an owned call, the sprints consumer ran
`Project.objects.filter(user_id=...)` — direct ownership only, ignoring
the membership model the rest of the app uses — and the inbox consumer
checked nothing, because a user joining their own group is safe by
construction.

Three answers to one question is how a gap goes unnoticed. Here each
stream declares its own rule in one place, and the consumer asks
without knowing what the rule is.
"""

from __future__ import annotations

from abc import ABC, abstractmethod

from channels.db import database_sync_to_async

from apps.realtime.streams import Stream


class Subscription(ABC):
    """The rule for one stream."""

    stream: Stream

    @abstractmethod
    async def allows(self, user, key: str) -> bool:
        """Whether `user` may listen to this stream scoped to `key`."""

    def group(self, key: str) -> str:
        return self.stream.group(key)


class ProjectSubscription(Subscription):
    """Anyone with an active membership on the project.

    Membership, not `project.user_id`. The old sprints consumer checked
    ownership directly, which quietly excluded every teammate on a
    project they did not own — they could see the board over HTTP and
    then never receive a live update for it.
    """

    stream = Stream.PROJECT

    async def allows(self, user, key: str) -> bool:
        return await self._is_member(user, key)

    @staticmethod
    @database_sync_to_async
    def _is_member(user, project_id: str) -> bool:
        from apps.projects.access import ProjectAccess

        return (
            ProjectAccess.projects_for(user).filter(pk=project_id).exists()
        )


class InboxSubscription(Subscription):
    """Your own inbox, and only ever your own.

    No database call: the only key that can be allowed is the reader's
    own id, so comparing is the whole check.
    """

    stream = Stream.INBOX

    async def allows(self, user, key: str) -> bool:
        return str(getattr(user, 'id', '')) == str(key)


#: Every stream a client may subscribe to over the app socket. Voice is
#: absent deliberately — it keeps its own endpoint, because binary
#: audio and JSON fan-out want different connections.
SUBSCRIPTIONS: dict[str, Subscription] = {
    subscription.stream.value: subscription
    for subscription in (ProjectSubscription(), InboxSubscription())
}
