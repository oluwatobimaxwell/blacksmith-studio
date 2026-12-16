"""Behaviour for filing agent-authored views against sprints and tasks.

A canvas is drawn in a conversation, which is where it was *said* rather
than where it belongs. Attaching it to a sprint or a task makes it
findable from the work — and, because it is a link and not a move, the
thread keeps its own copy of what was said.

The load-bearing property is that attaching widens who can read the
view: a teammate who was never in the conversation can open a canvas
filed against a sprint they are a member of, and no one else can.
"""

from __future__ import annotations

from datetime import timedelta

from django.db import IntegrityError, transaction
from django.urls import reverse
from django.utils import timezone

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser

from apps.ai.__tests__._canvas_world import HTML, CanvasAttachmentWorld
from apps.ai.agent_slugs import AgentSlug
from apps.ai.models import (
    CanvasAttachment,
    Message,
    MessageCanvas,
)

class CanvasAttachmentModelTests(CanvasAttachmentWorld):
    def test_should_refuse_an_attachment_with_no_target(self) -> None:
        """A link to nothing is not a link."""
        canvas = self._draw()
        with self.assertRaises(IntegrityError), transaction.atomic():
            CanvasAttachment.objects.create(canvas=canvas)

    def test_should_refuse_an_attachment_to_both_at_once(self) -> None:
        """Both set would leave every surface reading this table to
        decide for itself which one wins."""
        canvas = self._draw()
        with self.assertRaises(IntegrityError), transaction.atomic():
            CanvasAttachment.objects.create(
                canvas=canvas, sprint=self.sprint, task=self.task,
            )

    def test_should_let_one_view_live_in_several_places(self) -> None:
        """Attaching links rather than moves, so the same drawing can be
        on the sprint and on the task it is about."""
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)
        CanvasAttachment.objects.create(canvas=canvas, task=self.task)
        self.assertEqual(canvas.attachments.count(), 2)

    def test_should_treat_filing_the_same_view_twice_as_one_statement(
        self,
    ) -> None:
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)
        with self.assertRaises(IntegrityError), transaction.atomic():
            CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)


class CanvasFiledByAnAgentTests(CanvasAttachmentWorld):
    """The agent files the view as it draws it.

    It cannot file one afterwards: `replay_shape` strips `canvas_id` from
    history precisely so the model stops inventing ids, so it has no way
    to name a canvas it drew on an earlier turn.
    """

    def test_should_file_a_view_against_the_sprint_it_names(self) -> None:
        canvas = self._draw(sprint_id=str(self.sprint.id))
        attachment = canvas.attachments.get()
        self.assertEqual(attachment.sprint_id, self.sprint.id)
        self.assertIsNone(attachment.task_id)

    def test_should_credit_the_agent_that_drew_it(self) -> None:
        canvas = self._draw(sprint_id=str(self.sprint.id))
        self.assertEqual(
            canvas.attachments.get().attached_by_agent_slug, AgentSlug.MAYA,
        )

    def test_should_file_a_view_against_a_task(self) -> None:
        canvas = self._draw(task_id=str(self.task.id))
        self.assertEqual(canvas.attachments.get().task_id, self.task.id)

    def test_should_still_draw_a_view_it_could_not_file(self) -> None:
        """The ids come from the model, so they can name a sprint in
        another project. Losing the drawing over a bad id would be the
        wrong trade — the reader asked for the view, not the filing."""
        other = Project.objects.create(
            user=CustomUser.objects.create_user(
                email='bee@example.com', password='x', first_name='Bee',
            ),
            name='Elsewhere',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        today = timezone.now().date()
        foreign = Sprint.objects.create(
            project=other, number=1, code='ELS', name='S1',
            status=SprintStatus.PLANNED,
            start_date=today, end_date=today + timedelta(days=14),
        )
        canvas = self._draw(sprint_id=str(foreign.id))
        self.assertEqual(canvas.html, HTML)
        self.assertEqual(canvas.attachments.count(), 0)

    def test_should_survive_an_id_that_is_not_an_id(self) -> None:
        """The model wrote something id-shaped and was wrong about it."""
        canvas = self._draw(sprint_id='the-first-one')
        self.assertEqual(canvas.attachments.count(), 0)

    def test_should_not_file_a_view_nobody_asked_it_to(self) -> None:
        canvas = self._draw()
        self.assertEqual(canvas.attachments.count(), 0)


class AttachedCanvasAccessTests(CanvasAttachmentWorld):
    """Who can open a filed view.

    This is the point of the feature: a view attached to a sprint is
    part of that sprint's record, and a member who was never in the
    thread should be able to open it.
    """

    def setUp(self) -> None:
        super().setUp()
        self.teammate = CustomUser.objects.create_user(
            email='kofi@example.com', password='x', first_name='Kofi',
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.teammate,
        )
        self.stranger = CustomUser.objects.create_user(
            email='stranger@example.com', password='x', first_name='Zed',
        )
        self.canvas = self._draw()
        self.url = reverse(
            'ai-canvas-detail', kwargs={'canvas_id': self.canvas.id},
        )

    def test_should_hide_an_unfiled_view_from_the_rest_of_the_project(
        self,
    ) -> None:
        """Until it is filed, a canvas is only what was said in one
        thread, and being on the project is not being in the room."""
        response = self._client(self.teammate).get(self.url)
        self.assertEqual(response.status_code, 404)

    def test_should_open_a_filed_view_to_a_project_member(self) -> None:
        CanvasAttachment.objects.create(
            canvas=self.canvas, sprint=self.sprint,
        )
        response = self._client(self.teammate).get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['html'], HTML)

    def test_should_open_a_view_filed_against_a_task(self) -> None:
        CanvasAttachment.objects.create(canvas=self.canvas, task=self.task)
        self.assertEqual(
            self._client(self.teammate).get(self.url).status_code, 200,
        )

    def test_should_still_hide_a_filed_view_from_outside_the_project(
        self,
    ) -> None:
        CanvasAttachment.objects.create(
            canvas=self.canvas, sprint=self.sprint,
        )
        self.assertEqual(
            self._client(self.stranger).get(self.url).status_code, 404,
        )

    def test_should_keep_showing_it_to_the_thread(self) -> None:
        CanvasAttachment.objects.create(
            canvas=self.canvas, sprint=self.sprint,
        )
        self.assertEqual(
            self._client(self.user).get(self.url).status_code, 200,
        )


class CanvasSurvivesItsThreadTests(CanvasAttachmentWorld):
    """A filed view outlives the conversation that drew it.

    Clearing an old thread should not quietly take a diagram off a
    sprint. The message link breaks; the view stays, and stays readable
    through the sprint it was filed against.
    """

    def test_should_keep_a_filed_view_when_its_thread_is_cleared(
        self,
    ) -> None:
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)
        Message.objects.filter(conversation=self.convo).delete()
        canvas.refresh_from_db()
        self.assertTrue(canvas.is_orphaned)
        self.assertEqual(canvas.html, HTML)

    def test_should_keep_it_on_the_sprint(self) -> None:
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)
        Message.objects.filter(conversation=self.convo).delete()
        self.assertEqual(self.sprint.canvas_attachments.count(), 1)

    def test_should_still_open_from_the_sprint_afterwards(self) -> None:
        """Surviving in the table is not the point — being readable is."""
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)
        Message.objects.filter(conversation=self.convo).delete()
        response = self._client(self.user).get(
            reverse('ai-canvas-detail', kwargs={'canvas_id': canvas.id}),
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['html'], HTML)

    def test_should_keep_a_view_filed_against_a_task(self) -> None:
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, task=self.task)
        Message.objects.filter(conversation=self.convo).delete()
        self.assertTrue(MessageCanvas.objects.filter(pk=canvas.id).exists())

    def test_should_let_an_unfiled_view_go_with_its_thread(self) -> None:
        """Nothing claims it: no thread to read it in, no sprint to find
        it from. Keeping it would be accumulating rows nobody can
        reach."""
        canvas = self._draw()
        Message.objects.filter(conversation=self.convo).delete()
        self.assertFalse(MessageCanvas.objects.filter(pk=canvas.id).exists())

    def test_should_drop_an_orphan_whose_last_filing_goes(self) -> None:
        """The sprint was the only thing keeping it reachable. Once that
        is gone the view is readable from nowhere, and keeping it would
        be accumulating rows nobody can open."""
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)
        Message.objects.filter(conversation=self.convo).delete()
        self.sprint.delete()
        self.assertFalse(MessageCanvas.objects.filter(pk=canvas.id).exists())

    def test_should_keep_an_orphan_that_is_still_filed_elsewhere(
        self,
    ) -> None:
        canvas = self._draw()
        CanvasAttachment.objects.create(canvas=canvas, sprint=self.sprint)
        CanvasAttachment.objects.create(canvas=canvas, task=self.task)
        Message.objects.filter(conversation=self.convo).delete()
        canvas.attachments.filter(sprint=self.sprint).delete()
        self.assertTrue(MessageCanvas.objects.filter(pk=canvas.id).exists())

    def test_should_keep_a_view_that_still_has_its_thread(self) -> None:
        """Unfiling is a statement about the sprint, not about the view.
        It is still readable where it was drawn."""
        canvas = self._draw()
        attachment = CanvasAttachment.objects.create(
            canvas=canvas, sprint=self.sprint,
        )
        attachment.delete()
        self.assertTrue(MessageCanvas.objects.filter(pk=canvas.id).exists())


class CanvasAttachmentEndpointTests(CanvasAttachmentWorld):
    def setUp(self) -> None:
        super().setUp()
        self.canvas = self._draw()
        self.list_url = reverse('canvas-attachment-list')

    def test_should_list_the_views_filed_against_a_sprint(self) -> None:
        CanvasAttachment.objects.create(
            canvas=self.canvas, sprint=self.sprint,
        )
        response = self._client(self.user).get(
            self.list_url, {'sprint_id': str(self.sprint.id)},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(
            response.data['results'][0]['canvas']['title'], 'Service topology',
        )

    def test_should_not_ship_the_document_in_a_listing(self) -> None:
        """A sprint asks for every view attached to it. Ten bodies to
        draw ten cards would make the page pay for documents nobody has
        opened."""
        CanvasAttachment.objects.create(
            canvas=self.canvas, sprint=self.sprint,
        )
        response = self._client(self.user).get(
            self.list_url, {'sprint_id': str(self.sprint.id)},
        )
        self.assertNotIn('html', response.data['results'][0]['canvas'])

    def test_should_keep_a_sprint_listing_to_that_sprint(self) -> None:
        CanvasAttachment.objects.create(canvas=self.canvas, task=self.task)
        response = self._client(self.user).get(
            self.list_url, {'sprint_id': str(self.sprint.id)},
        )
        self.assertEqual(response.data['results'], [])

    def test_should_file_a_view_the_reader_asks_for(self) -> None:
        response = self._client(self.user).post(
            self.list_url,
            {'canvas_id': str(self.canvas.id), 'sprint_id': str(self.sprint.id)},
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['canvas']['id'], str(self.canvas.id))
        self.assertTrue(
            CanvasAttachment.objects.filter(
                canvas=self.canvas, sprint=self.sprint,
            ).exists(),
        )

    def test_should_answer_the_same_way_when_it_is_already_filed(
        self,
    ) -> None:
        """Filing twice is the same statement, so the second attempt
        returns the first rather than failing at the constraint."""
        payload = {
            'canvas_id': str(self.canvas.id), 'sprint_id': str(self.sprint.id),
        }
        first = self._client(self.user).post(
            self.list_url, payload, format='json',
        )
        second = self._client(self.user).post(
            self.list_url, payload, format='json',
        )
        self.assertEqual(second.status_code, 201)
        self.assertEqual(first.data['id'], second.data['id'])
        self.assertEqual(CanvasAttachment.objects.count(), 1)

    def test_should_refuse_to_file_in_two_places_at_once(self) -> None:
        response = self._client(self.user).post(
            self.list_url,
            {
                'canvas_id': str(self.canvas.id),
                'sprint_id': str(self.sprint.id),
                'task_id': str(self.task.id),
            },
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_should_refuse_to_file_a_view_the_reader_cannot_see(
        self,
    ) -> None:
        """An attachment is a read grant — anyone who can see the sprint
        can then open the view — so filing something you cannot see would
        be a way to move a document between projects."""
        stranger = CustomUser.objects.create_user(
            email='zed@example.com', password='x', first_name='Zed',
        )
        ProjectMembership.objects.create(project=self.project, user=stranger)
        response = self._client(stranger).post(
            self.list_url,
            {'canvas_id': str(self.canvas.id), 'sprint_id': str(self.sprint.id)},
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_should_refuse_to_file_into_someone_elses_project(self) -> None:
        outsider = CustomUser.objects.create_user(
            email='out@example.com', password='x', first_name='Out',
        )
        response = self._client(outsider).post(
            self.list_url,
            {'canvas_id': str(self.canvas.id), 'sprint_id': str(self.sprint.id)},
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_should_unfile_without_destroying_the_view(self) -> None:
        """Detaching is a statement about where the view belongs, not
        about whether it should exist. It stays in the thread."""
        attachment = CanvasAttachment.objects.create(
            canvas=self.canvas, sprint=self.sprint,
        )
        url = reverse('canvas-attachment-detail', kwargs={'pk': attachment.id})
        response = self._client(self.user).delete(url)
        self.assertEqual(response.status_code, 204)
        self.assertFalse(CanvasAttachment.objects.exists())
        self.assertTrue(MessageCanvas.objects.filter(pk=self.canvas.id).exists())

    def test_should_require_authentication(self) -> None:
        response = self._client(None).get(self.list_url)
        self.assertIn(response.status_code, (401, 403))
