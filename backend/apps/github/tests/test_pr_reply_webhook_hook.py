"""The webhook's `issue_comment` handler queues a reply whenever a
non-bot comment lands on a PR thread. These tests lock down the
enqueue behaviour at the webhook seam — that Lars doesn't reply to
himself, that unlinked repos and unowned pull requests don't fire, and
that the persist path stays intact.

`ReviewDispatch` is patched so nothing reaches a queue. The reply pass
itself is exercised in `services.developer.review`.
"""

from __future__ import annotations

import hashlib
import hmac
import json
from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.github.models import ReviewComment

from apps.github.tests._factories import make_project, make_sprint, make_task

_URL = '/api/webhooks/github'
_SECRET = 'whsec_test'


def _sign(body: bytes) -> str:
    return 'sha256=' + hmac.new(
        _SECRET.encode(), body, hashlib.sha256,
    ).hexdigest()


def _send(client, *, body, delivery_id: str = 'd-1'):
    raw = json.dumps(body).encode()
    return client.post(
        _URL,
        data=raw,
        content_type='application/json',
        HTTP_X_GITHUB_EVENT='issue_comment',
        HTTP_X_GITHUB_DELIVERY=delivery_id,
        HTTP_X_HUB_SIGNATURE_256=_sign(raw),
    )


def _comment_body(
    *,
    author: str = 'apprentice',
    comment_id: int = 4200,
    pr_number: int = 8,
) -> dict:
    return {
        'action': 'created',
        'repository': {'full_name': 'octo/repo'},
        'issue': {
            'number': pr_number,
            'pull_request': {'url': 'x'},
        },
        'comment': {
            'id': comment_id,
            'body': 'why does this matter?',
            'created_at': '2026-06-03T10:00:00Z',
            'user': {'login': author},
        },
    }


@override_settings(GITHUB_WEBHOOK_SECRET=_SECRET)
@mock.patch(
    # Webhook dispatcher lazy-imports the dispatcher inside the method
    # (to avoid taking a module-import dep on the reviewer), so patch
    # the source module rather than the import site.
    'apps.github.services.code_review.dispatch.ReviewDispatch.reply',
)
class IssueCommentEnqueueTests(APITestCase):
    @staticmethod
    def _owned_pr(project, pr_number: int = 8):
        """A task that owns the pull request the comment lands on.

        Required now: a reply is written from the ticket's seat, so a
        pull request no ticket owns is one Lars has no standing to
        answer on.
        """
        task = make_task(make_sprint(project))
        task.github_pr_number = pr_number
        task.save(update_fields=['github_pr_number'])
        return task

    def test_apprentice_reply_enqueues_pr_reply(
        self, mock_delay: mock.MagicMock,
    ) -> None:
        project = make_project(repo_full_name='octo/repo')
        task = self._owned_pr(project)

        r = _send(self.client, body=_comment_body(author='apprentice'))

        self.assertEqual(r.status_code, 202)
        # Comment is still persisted (existing behaviour).
        self.assertEqual(ReviewComment.objects.count(), 1)
        mock_delay.assert_called_once()
        (dispatched, *_), _ = mock_delay.call_args
        self.assertEqual(dispatched.pk, task.pk)

    def test_pull_request_no_task_owns_does_not_enqueue(
        self, mock_delay: mock.MagicMock,
    ) -> None:
        # Opened outside the sprint flow. The comment is still kept —
        # the audit trail does not depend on anyone answering it.
        make_project(repo_full_name='octo/repo')

        r = _send(self.client, body=_comment_body(author='apprentice'))

        self.assertEqual(r.status_code, 202)
        self.assertEqual(ReviewComment.objects.count(), 1)
        mock_delay.assert_not_called()

    def test_bot_own_comment_does_not_enqueue(
        self, mock_delay: mock.MagicMock,
    ) -> None:
        # If Lars replies to himself we get a runaway loop. The bot
        # login is read from `ReviewConfig.from_settings()`; here we
        # set it explicitly so the test doesn't depend on whatever the
        # deploy config picks.
        self._owned_pr(make_project(repo_full_name='octo/repo'))
        with override_settings(PR_REVIEW_BOT_LOGIN='lars-bot[bot]'):
            r = _send(
                self.client,
                body=_comment_body(author='lars-bot[bot]'),
            )

        self.assertEqual(r.status_code, 202)
        # Comment still lands in the DB (audit trail).
        self.assertEqual(ReviewComment.objects.count(), 1)
        # But the reply task never fires.
        mock_delay.assert_not_called()

    def test_comment_with_no_author_does_not_enqueue(
        self, mock_delay: mock.MagicMock,
    ) -> None:
        # GitHub occasionally strips the `user` field on ghost/deleted
        # accounts. Skip the enqueue rather than crash.
        self._owned_pr(make_project(repo_full_name='octo/repo'))
        body = _comment_body()
        body['comment'].pop('user')

        r = _send(self.client, body=body)

        self.assertEqual(r.status_code, 202)
        mock_delay.assert_not_called()

    def test_unlinked_repo_does_not_enqueue(
        self, mock_delay: mock.MagicMock,
    ) -> None:
        # Comment on a repo Blacksmith has no project for — nothing
        # to reply about.
        r = _send(self.client, body=_comment_body())

        self.assertEqual(r.status_code, 202)
        self.assertEqual(ReviewComment.objects.count(), 0)
        mock_delay.assert_not_called()

    def test_plain_issue_comment_does_not_enqueue(
        self, mock_delay: mock.MagicMock,
    ) -> None:
        # `issue_comment` also fires on non-PR issues. Skip.
        make_project(repo_full_name='octo/repo')
        body = _comment_body()
        body['issue'].pop('pull_request')

        r = _send(self.client, body=body)

        self.assertEqual(r.status_code, 202)
        self.assertEqual(ReviewComment.objects.count(), 0)
        mock_delay.assert_not_called()

    def test_non_created_action_does_not_enqueue(
        self, mock_delay: mock.MagicMock,
    ) -> None:
        # Edited / deleted / etc. GitHub actions arrive on the same
        # event; only `created` should ever fire the reply.
        make_project(repo_full_name='octo/repo')
        body = _comment_body()
        body['action'] = 'edited'

        r = _send(self.client, body=body)

        self.assertEqual(r.status_code, 202)
        self.assertEqual(ReviewComment.objects.count(), 0)
        mock_delay.assert_not_called()
