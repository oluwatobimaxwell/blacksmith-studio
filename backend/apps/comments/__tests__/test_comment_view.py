"""HTTP-layer tests for `/api/comments/{subject_type}/{subject_id}/`.

The service layer is exercised elsewhere; here we lock in the REST
contract: subject resolution through the registry, access via
`ProjectAccess`, POST returns the `{comment, agent_reply}` envelope,
list respects `ordering` + `include_deleted`, PATCH/DELETE are author-
only.
"""

from __future__ import annotations

from unittest.mock import patch
from uuid import uuid4

from rest_framework.test import APITestCase

from apps.comments.services.comment_service import PostResult

from apps.comments.models import Comment
from apps.comments.__tests__._factories import (
    make_project,
    make_sprint,
    make_task,
    make_task_comment,
    make_user,
)


def _url(task_id, pk=None) -> str:
    base = f'/api/comments/task/{task_id}/'
    return f'{base}{pk}/' if pk else base


class CommentListTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.task = make_task(make_sprint(make_project(self.user)))
        self.client.force_authenticate(user=self.user)

    def test_should_require_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        response = self.client.get(_url(self.task.id))
        self.assertEqual(response.status_code, 401)

    def test_should_404_when_subject_type_is_unknown(self) -> None:
        response = self.client.get(f'/api/comments/ghost/{self.task.id}/')
        self.assertEqual(response.status_code, 404)

    def test_should_404_when_subject_id_is_missing(self) -> None:
        response = self.client.get(_url(uuid4()))
        self.assertEqual(response.status_code, 404)

    def test_should_403_when_caller_cannot_reach_the_project(self) -> None:
        stranger = make_user(email='stranger@example.com')
        stranger_task = make_task(make_sprint(make_project(stranger)))
        response = self.client.get(_url(stranger_task.id))
        self.assertEqual(response.status_code, 403)

    def test_should_return_comments_newest_first_by_default(self) -> None:
        make_task_comment(
            self.task, body='oldest', author=self.user, minutes_ago=10,
        )
        make_task_comment(
            self.task, body='newest', author=self.user,
        )
        response = self.client.get(_url(self.task.id))
        self.assertEqual(response.status_code, 200)
        bodies = [row['body'] for row in response.data['results']]
        self.assertEqual(bodies, ['newest', 'oldest'])

    def test_should_reverse_via_ordering_query_param(self) -> None:
        make_task_comment(
            self.task, body='oldest', author=self.user, minutes_ago=10,
        )
        make_task_comment(
            self.task, body='newest', author=self.user,
        )
        response = self.client.get(
            _url(self.task.id), {'ordering': 'created_at'},
        )
        bodies = [row['body'] for row in response.data['results']]
        self.assertEqual(bodies, ['oldest', 'newest'])

    def test_should_hide_soft_deleted_rows_by_default(self) -> None:
        alive = make_task_comment(self.task, body='alive', author=self.user)
        deleted = make_task_comment(self.task, body='gone', author=self.user)
        Comment.objects.filter(id=deleted.id).update(
            deleted_at='2026-07-18T00:00:00Z',
        )
        response = self.client.get(_url(self.task.id))
        ids = {row['id'] for row in response.data['results']}
        self.assertEqual(ids, {str(alive.id)})

    def test_should_include_deleted_when_requested(self) -> None:
        alive = make_task_comment(self.task, body='alive', author=self.user)
        deleted = make_task_comment(self.task, body='gone', author=self.user)
        Comment.objects.filter(id=deleted.id).update(
            deleted_at='2026-07-18T00:00:00Z',
        )
        response = self.client.get(
            _url(self.task.id), {'include_deleted': 'true'},
        )
        ids = {row['id'] for row in response.data['results']}
        self.assertEqual(ids, {str(alive.id), str(deleted.id)})


class CommentCreateTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.task = make_task(
            make_sprint(make_project(self.user), agent_slugs=['naledi']),
        )
        self.client.force_authenticate(user=self.user)

    @patch('apps.comments.views.comment_view.CommentService.post_comment')
    def test_should_return_the_envelope_with_agent_reply(
        self, post_comment,
    ) -> None:
        user_comment = make_task_comment(
            self.task, body='ping', author=self.user,
        )
        agent_reply = make_task_comment(
            self.task, body='on it', agent_slug='naledi',
        )
        post_comment.return_value = PostResult(
            comment=user_comment, agent_reply=agent_reply,
        )

        response = self.client.post(
            _url(self.task.id),
            {'body': 'ping @naledi'},
            format='json',
        )
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.data['comment']['body'], 'ping')
        self.assertEqual(response.data['agent_reply']['body'], 'on it')

    @patch('apps.comments.views.comment_view.CommentService.post_comment')
    def test_should_return_null_agent_reply_when_no_target(
        self, post_comment,
    ) -> None:
        user_comment = make_task_comment(
            self.task, body='hmm', author=self.user,
        )
        post_comment.return_value = PostResult(
            comment=user_comment, agent_reply=None,
        )
        response = self.client.post(
            _url(self.task.id), {'body': 'hmm'}, format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data['agent_reply'])

    def test_should_reject_empty_body(self) -> None:
        response = self.client.post(
            _url(self.task.id), {'body': ''}, format='json',
        )
        self.assertEqual(response.status_code, 400)


class CommentPatchTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.other = make_user(email='other@example.com')
        self.task = make_task(make_sprint(make_project(self.user)))
        self.comment = make_task_comment(
            self.task, body='original', author=self.user,
        )
        self.client.force_authenticate(user=self.user)

    def test_should_update_own_comment_and_stamp_edited_at(self) -> None:
        response = self.client.patch(
            _url(self.task.id, self.comment.id),
            {'body': 'updated'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['body'], 'updated')
        self.comment.refresh_from_db()
        self.assertEqual(self.comment.body, 'updated')
        self.assertIsNotNone(self.comment.edited_at)

    def test_should_404_when_caller_did_not_author_the_comment(self) -> None:
        theirs = make_task_comment(
            self.task, body='theirs', author=self.other,
        )
        response = self.client.patch(
            _url(self.task.id, theirs.id),
            {'body': 'sneaky'},
            format='json',
        )
        # `get_queryset` scopes writes to author-only rows, so DRF's
        # own get_object() returns 404 rather than 403 — which keeps
        # us from leaking the other author's comment id.
        self.assertEqual(response.status_code, 404)


class CommentDeleteTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.task = make_task(make_sprint(make_project(self.user)))
        self.comment = make_task_comment(
            self.task, body='body', author=self.user,
        )
        self.client.force_authenticate(user=self.user)

    def test_should_soft_delete_own_comment(self) -> None:
        response = self.client.delete(_url(self.task.id, self.comment.id))
        self.assertEqual(response.status_code, 204)
        self.comment.refresh_from_db()
        self.assertIsNotNone(self.comment.deleted_at)
        self.assertEqual(self.comment.body, '')

    def test_should_404_when_caller_did_not_author_the_comment(self) -> None:
        other = make_user(email='other@example.com')
        theirs = make_task_comment(
            self.task, body='theirs', author=other,
        )
        response = self.client.delete(_url(self.task.id, theirs.id))
        self.assertEqual(response.status_code, 404)
