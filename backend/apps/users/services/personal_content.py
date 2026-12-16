"""`PersonalContent` — what was someone's alone, deleted with their account.

Their private chats with the agents, the calls they held alone, what the platform learned about them, their plans
and checks, and the files they put up. Anything another person was part of stays, under their nameless account."""

from __future__ import annotations

import logging

from django.db.models import Exists, OuterRef, ProtectedError

from apps.ai.models import Call, CallParticipant, CheckRequest, ClaimCheck, Conversation, ConversationParticipant, DevelopmentPlan
from apps.uploads.models import Upload
from apps.uploads.services import Bucket

__all__ = ['PersonalContent']

logger = logging.getLogger(__name__)

#: Rows that hold only what was theirs, removed whole.
OWN_ROWS = (DevelopmentPlan, CheckRequest, ClaimCheck)


class PersonalContent:
    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def erase(self, user) -> None:
        other_caller = CallParticipant.objects.filter(call=OuterRef('pk'), user__isnull=False).exclude(user=user)
        self.delete(Call.objects.filter(user=user).exclude(Exists(other_caller)), 'calls')
        theirs = ConversationParticipant.objects.filter(user=user).values('conversation')
        other_person = ConversationParticipant.objects.filter(conversation=OuterRef('pk'), user__isnull=False).exclude(user=user)
        self.delete(Conversation.objects.filter(pk__in=theirs).exclude(Exists(other_person)), 'conversations')
        for model in OWN_ROWS:
            self.delete(model.objects.filter(user=user), model._meta.verbose_name_plural)
        self._delete_uploads(user)

    def _delete_uploads(self, user) -> None:
        """Each file from the bucket, then its row. A file the bucket will not let go of is logged, not kept."""
        for upload in Upload.objects.filter(user=user):
            try:
                self._bucket.delete(upload.key)
            except Exception:  # noqa: BLE001 — logged for support to clear by hand
                logger.warning('account deletion: could not remove %s from the bucket', upload.key, exc_info=True)
            upload.delete()

    @staticmethod
    def delete(queryset, what: str) -> None:
        """Rows something else still protects stay, and are logged: the account is erased all the same."""
        try:
            queryset.delete()
        except ProtectedError:
            logger.exception('account deletion: could not delete %s', what)
