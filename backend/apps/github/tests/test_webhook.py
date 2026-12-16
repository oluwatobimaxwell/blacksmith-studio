from __future__ import annotations

import hashlib
import hmac
import json

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.github.models import PullRequest, ReviewComment
from apps.github.models.pull_request import PullRequestStatus

from apps.github.tests._factories import make_project, make_user

_URL = '/api/webhooks/github'
_SECRET = 'whsec_test'


def _sign(body: bytes) -> str:
    return 'sha256=' + hmac.new(
        _SECRET.encode(), body, hashlib.sha256,
    ).hexdigest()


def _send(client, *, body, event, delivery_id='d-1', sig=None):
    raw = json.dumps(body).encode()
    return client.post(
        _URL,
        data=raw,
        content_type='application/json',
        HTTP_X_GITHUB_EVENT=event,
        HTTP_X_GITHUB_DELIVERY=delivery_id,
        HTTP_X_HUB_SIGNATURE_256=sig if sig is not None else _sign(raw),
    )


@override_settings(GITHUB_WEBHOOK_SECRET=_SECRET)
class WebhookPullRequestTests(APITestCase):
    def test_pr_opened_creates_pr_row(self) -> None:
        project = make_project(repo_full_name='octo/repo')
        body = {
            'action': 'opened',
            'repository': {'full_name': 'octo/repo'},
            'pull_request': {
                'number': 7,
                'draft': False,
                'head': {'ref': 'feat/x', 'sha': 'c' * 40},
            },
        }

        r = _send(self.client, body=body, event='pull_request')

        self.assertEqual(r.status_code, 202)
        pr = PullRequest.objects.get(project=project, pr_number=7)
        self.assertEqual(pr.status, PullRequestStatus.OPEN)
        self.assertEqual(pr.head_sha, 'c' * 40)
        self.assertEqual(pr.head_branch, 'feat/x')

    def test_pr_closed_with_merged_sets_merged(self) -> None:
        project = make_project(repo_full_name='octo/repo')
        body = {
            'action': 'closed',
            'repository': {'full_name': 'octo/repo'},
            'pull_request': {
                'number': 7,
                'merged': True,
                'merged_at': '2026-06-03T10:00:00Z',
                'head': {'ref': 'feat/x', 'sha': 'c' * 40},
            },
        }

        _send(self.client, body=body, event='pull_request')

        pr = PullRequest.objects.get(project=project, pr_number=7)
        self.assertEqual(pr.status, PullRequestStatus.MERGED)
        self.assertIsNotNone(pr.merged_at)


@override_settings(GITHUB_WEBHOOK_SECRET=_SECRET)
class WebhookReviewCommentTests(APITestCase):
    def test_review_comment_created_persists_comment(self) -> None:
        project = make_project(repo_full_name='octo/repo')
        body = {
            'action': 'created',
            'repository': {'full_name': 'octo/repo'},
            'pull_request': {
                'number': 4,
                'head': {'ref': 'feat/a', 'sha': 'd' * 40},
            },
            'comment': {
                'id': 1001,
                'body': 'looks good',
                'created_at': '2026-06-03T10:00:00Z',
            },
        }

        _send(self.client, body=body, event='pull_request_review_comment')

        pr = PullRequest.objects.get(project=project, pr_number=4)
        comment = ReviewComment.objects.get(github_comment_id=1001)
        self.assertEqual(comment.pull_request, pr)
        self.assertEqual(comment.body, 'looks good')

    def test_review_comment_reply_to_links(self) -> None:
        make_project(repo_full_name='octo/repo')

        first = {
            'action': 'created',
            'repository': {'full_name': 'octo/repo'},
            'pull_request': {'number': 4, 'head': {'ref': 'x', 'sha': 's'}},
            'comment': {'id': 2001, 'body': 'first', 'created_at': '2026-06-03T10:00:00Z'},
        }
        reply = {
            **first,
            'comment': {
                'id': 2002, 'body': 'reply', 'in_reply_to_id': 2001,
                'created_at': '2026-06-03T10:01:00Z',
            },
        }
        _send(self.client, body=first, event='pull_request_review_comment', delivery_id='d-1')
        _send(self.client, body=reply, event='pull_request_review_comment', delivery_id='d-2')

        parent = ReviewComment.objects.get(github_comment_id=2001)
        child = ReviewComment.objects.get(github_comment_id=2002)
        self.assertEqual(child.reply_to, parent)

    def test_duplicate_delivery_idempotent(self) -> None:
        make_project(repo_full_name='octo/repo')
        body = {
            'action': 'created',
            'repository': {'full_name': 'octo/repo'},
            'pull_request': {'number': 4, 'head': {'ref': 'x', 'sha': 's'}},
            'comment': {'id': 3001, 'body': 'hi', 'created_at': '2026-06-03T10:00:00Z'},
        }

        _send(self.client, body=body, event='pull_request_review_comment', delivery_id='d-1')
        _send(self.client, body=body, event='pull_request_review_comment', delivery_id='d-2')

        self.assertEqual(ReviewComment.objects.count(), 1)

    def test_issue_comment_on_pr_persists(self) -> None:
        make_project(repo_full_name='octo/repo')
        body = {
            'action': 'created',
            'repository': {'full_name': 'octo/repo'},
            'issue': {'number': 8, 'pull_request': {'url': 'x'}},
            'comment': {'id': 4001, 'body': 'pr-level comment', 'created_at': '2026-06-03T10:00:00Z'},
        }

        _send(self.client, body=body, event='issue_comment')

        self.assertEqual(ReviewComment.objects.count(), 1)
        self.assertEqual(ReviewComment.objects.first().pull_request.pr_number, 8)


@override_settings(GITHUB_WEBHOOK_SECRET=_SECRET)
class WebhookSecurityTests(APITestCase):
    def test_bad_signature_rejected(self) -> None:
        make_project(repo_full_name='octo/repo')
        body = {
            'action': 'opened',
            'repository': {'full_name': 'octo/repo'},
            'pull_request': {'number': 1, 'head': {'ref': 'x', 'sha': 's'}},
        }
        r = _send(self.client, body=body, event='pull_request', sig='sha256=' + 'a' * 64)
        self.assertEqual(r.status_code, 401)
        self.assertEqual(PullRequest.objects.count(), 0)

    def test_missing_delivery_id_400(self) -> None:
        body = {
            'action': 'opened',
            'repository': {'full_name': 'octo/repo'},
            'pull_request': {'number': 1, 'head': {'ref': 'x', 'sha': 's'}},
        }
        raw = json.dumps(body).encode()
        r = self.client.post(
            _URL, data=raw, content_type='application/json',
            HTTP_X_GITHUB_EVENT='pull_request',
            HTTP_X_HUB_SIGNATURE_256=_sign(raw),
        )
        self.assertEqual(r.status_code, 400)

    def test_unknown_repo_ignored(self) -> None:
        body = {
            'action': 'opened',
            'repository': {'full_name': 'nobody/nope'},
            'pull_request': {'number': 1, 'head': {'ref': 'x', 'sha': 's'}},
        }
        r = _send(self.client, body=body, event='pull_request')
        self.assertEqual(r.status_code, 202)
        self.assertEqual(PullRequest.objects.count(), 0)


class WebhookConfigTests(APITestCase):
    @override_settings(GITHUB_WEBHOOK_SECRET='', DEBUG=False)
    def test_503_when_secret_missing_in_prod(self) -> None:
        body = {'action': 'opened', 'repository': {'full_name': 'octo/repo'}}
        r = self.client.post(
            _URL, data=json.dumps(body), content_type='application/json',
            HTTP_X_GITHUB_EVENT='pull_request',
            HTTP_X_GITHUB_DELIVERY='d-3',
        )
        self.assertEqual(r.status_code, 503)


@override_settings(GITHUB_WEBHOOK_SECRET=_SECRET)
class WebhookInstallationLifecycleTests(APITestCase):
    def test_created_stamps_matching_repos(self) -> None:
        project = make_project(repo_full_name='octo/repo')
        body = {
            'action': 'created',
            'installation': {'id': 42},
            'repositories': [{'full_name': 'octo/repo'}],
        }
        r = _send(self.client, body=body, event='installation')
        self.assertIn(r.status_code, (200, 202))
        project.refresh_from_db()
        self.assertEqual(project.github_installation_id, 42)

    def test_created_skips_rows_with_different_installation(self) -> None:
        project = make_project(
            repo_full_name='octo/repo', github_installation_id=99,
        )
        body = {
            'action': 'created',
            'installation': {'id': 42},
            'repositories': [{'full_name': 'octo/repo'}],
        }
        _send(self.client, body=body, event='installation')
        project.refresh_from_db()
        self.assertEqual(project.github_installation_id, 99)

    def test_deleted_clears_pointer_on_every_match(self) -> None:
        a = make_project(
            user=make_user(email='a@x.io'),
            repo_full_name='octo/a', github_installation_id=42,
        )
        b = make_project(
            user=make_user(email='b@x.io'),
            repo_full_name='octo/b', name='B', github_installation_id=42,
        )
        unrelated = make_project(
            user=make_user(email='c@x.io'),
            repo_full_name='octo/c', name='C', github_installation_id=99,
        )
        body = {
            'action': 'deleted',
            'installation': {'id': 42},
        }
        r = _send(self.client, body=body, event='installation')
        self.assertIn(r.status_code, (200, 202))
        a.refresh_from_db()
        b.refresh_from_db()
        unrelated.refresh_from_db()
        self.assertIsNone(a.github_installation_id)
        self.assertIsNone(b.github_installation_id)
        self.assertEqual(unrelated.github_installation_id, 99)

    def test_repositories_removed_clears_only_the_subset(self) -> None:
        kept = make_project(
            user=make_user(email='keep@x.io'),
            repo_full_name='octo/keep', github_installation_id=42,
        )
        dropped = make_project(
            user=make_user(email='drop@x.io'),
            repo_full_name='octo/drop', name='Drop',
            github_installation_id=42,
        )
        body = {
            'action': 'removed',
            'installation': {'id': 42},
            'repositories_removed': [{'full_name': 'octo/drop'}],
        }
        r = _send(self.client, body=body, event='installation_repositories')
        self.assertIn(r.status_code, (200, 202))
        kept.refresh_from_db()
        dropped.refresh_from_db()
        self.assertEqual(kept.github_installation_id, 42)
        self.assertIsNone(dropped.github_installation_id)
