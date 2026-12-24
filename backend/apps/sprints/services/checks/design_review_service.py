"""`DesignReviewService` — whether a ticket or a project session needs its design reviewed, the verdicts, and the gate on closing it."""

from __future__ import annotations

from typing import Iterable

from django.db import transaction

from apps.sprints.flow.services import FlowEntry
from apps.sprints.models import DesignReview, DesignReviewImage, DesignReviewResult, Task, TaskDomain
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.utils.subject_ids import is_open, project_of, runs_of

__all__ = ['DesignReviewService']


class DesignReviewService:
    #: The areas whose tickets change what people see: they need a design review unless somebody says otherwise.
    UI_DOMAINS = frozenset({TaskDomain.FRONTEND, TaskDomain.FULLSTACK, TaskDomain.MOBILE, TaskDomain.DESIGN})

    @classmethod
    def applies(cls, task: Task) -> bool:
        """Its project reviews design, and this ticket needs it: as somebody set, or else by its area. A project
        session's change is reviewed whenever its project reviews design. A Flow ticket has no design review step:
        its test, against the spec, judges what it needs."""
        from apps.sprints.flow.services.flow_mode import FlowMode

        if isinstance(task, Task) and FlowMode.applies(project_of(task)):
            return False
        return cls.applies_on_sprints(task)

    @classmethod
    def applies_on_sprints(cls, task: Task) -> bool:
        """Whether the ticket needs a design review once it is worked on sprints, whatever its project runs on now:
        what a switch back from Flow reads."""
        project = project_of(task)
        if not project.design_review_enabled:
            return False
        if not isinstance(task, Task):
            return True
        if task.needs_design_review is not None:
            return task.needs_design_review
        return task.domain in cls.UI_DOMAINS

    @staticmethod
    def needed(task) -> bool | None:
        """Whether somebody said a ticket needs a design review; None to go by its kind of work, as a project
        session always does."""
        return task.needs_design_review if isinstance(task, Task) else None

    @staticmethod
    def can_review(user, task: Task) -> bool:
        """The ticket's owner, or whoever manages its project, while it is open."""
        from apps.sprints.services.tasks.task_ownership import TaskOwnership

        return is_open(task) and TaskOwnership.may_decide(user, task)

    def reviews(self, task: Task) -> Iterable[DesignReview]:
        return task.design_reviews.select_related('reviewed_by').prefetch_related('images')

    def set_needed(self, task: Task, needed: bool | None) -> Task:
        """Whether this ticket goes through design review, decided for it; None leaves it to its kind of work."""
        self._ensure_open(task)
        task.needs_design_review = needed
        task.save(update_fields=['needs_design_review', 'updated_at'])
        self._announce(task)
        return task

    def review(self, task: Task, *, result: str, note: str = '', upload_ids: Iterable = (), user=None) -> DesignReview:
        """A verdict on how the change looks, kept with who gave it and any screenshots. Changes requested need a
        note: it is what the teammate works from."""
        from apps.sprints.services.chats.ticket_uploads import TicketUploads
        from apps.uploads.enums import UploadPurpose

        self._ensure_open(task)
        if result not in DesignReviewResult.values:
            raise TaskMutationError('A design review is approved or asks for changes.')
        note = note.strip()
        if result == DesignReviewResult.CHANGES_REQUESTED and not note:
            raise TaskMutationError('Say what to change, so it can be fixed.')
        with transaction.atomic():
            if isinstance(task, Task):
                # Before its first write: a review asking for changes moves the ticket (`FlowEntry` lock order).
                FlowEntry.lock(task)
            uploads = TicketUploads.take(
                user=user,
                purpose=UploadPurpose.DESIGN_REVIEW,
                owner_id=task.pk,
                upload_ids=[str(upload_id) for upload_id in upload_ids],
            )
            review = DesignReview.objects.create(**runs_of(task), result=result, note=note, reviewed_by=user)
            DesignReviewImage.objects.bulk_create(
                DesignReviewImage(
                    review=review,
                    file=upload.key,
                    original_name=upload.name,
                    content_type=upload.content_type,
                    size=upload.size,
                )
                for upload in uploads
            )
            task.design_review_result = result
            task.save(update_fields=['design_review_result', 'updated_at'])
            if result == DesignReviewResult.CHANGES_REQUESTED and isinstance(task, Task):
                from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

                TaskStageRouter().back_to_work(task)
        self._announce(task)
        return review

    @staticmethod
    def is_approved(task: Task) -> bool:
        return task.design_review_result == DesignReviewResult.APPROVED

    def refusal_to_accept(self, task: Task) -> str:
        """Why the ticket may not close yet for its design, or '' when it may."""
        if not self.applies(task) or self.is_approved(task):
            return ''
        if task.design_review_result == DesignReviewResult.CHANGES_REQUESTED:
            return 'The design review asked for changes. Get the design approved before closing the ticket.'
        return 'Get the design reviewed and approved before closing the ticket.'

    @staticmethod
    def _ensure_open(task: Task) -> None:
        if not is_open(task):
            raise TaskMutationError('This work is closed, so its design review is as it stands.')

    @staticmethod
    def _announce(task: Task) -> None:
        from apps.sprints.services.live import TaskLive

        def send() -> None:
            if isinstance(task, Task):
                TaskLive().publish(task.pk)
            TaskLive().publish_design_review(task)

        transaction.on_commit(send)
