"""`QaChecklistService` — a ticket's or a project session's test cases, their history, and how far they got."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Iterable

from django.db import transaction
from django.db.models import Max, Q, QuerySet

from apps.sprints.models import (
    CLOSED_STATUSES,
    QaCase,
    QaCaseKind,
    QaCaseMark,
    QaCaseResult,
    QaCaseSource,
    QaEvidence,
    SprintStatus,
    Task,
    TaskRun,
)
from apps.sprints.utils.subject_ids import is_open, live_of, runs_of, subject_of
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.checks.qa_evidence_store import QaEvidenceStore

if TYPE_CHECKING:
    from services.developer.qa import TestCaseDraft

__all__ = ['QaCaseAround', 'QaChecklistService', 'QaProgress']


@dataclass(frozen=True)
class QaCaseAround:
    """Where a case sits in the checklist, and the cases either side of it."""

    previous: dict | None
    next: dict | None
    position: int
    total: int


@dataclass(frozen=True)
class QaProgress:
    total: int
    passed: int
    failed: int

    @property
    def left(self) -> int:
        """Cases not yet passed: what stands between the owner and Accept."""
        return self.total - self.passed


class QaChecklistService:
    @staticmethod
    def checklist_of(subject) -> 'QuerySet[QaCase]':
        """A ticket's cases: its own, and those a chat that worked it wrote for it. A project session's are its own."""
        if isinstance(subject, Task):
            return QaCase.objects.filter(Q(task=subject) | Q(ticket=subject))
        return subject.qa_cases.all()

    @classmethod
    def reachable(cls, subject) -> 'QuerySet[QaCase]':
        """The cases an agent working `subject` may read and mark: its checklist, and in a chat, its tickets' own too."""
        if isinstance(subject, Task):
            return cls.checklist_of(subject)
        from apps.sprints.services.chats.session_tickets import SessionTickets

        tickets = SessionTickets.of(subject).values('task_id')
        return QaCase.objects.filter(Q(session=subject) | Q(task__in=tickets) | Q(ticket__in=tickets))

    def cases(self, task: Task) -> Iterable[QaCase]:
        return self._ordered(self.checklist_of(task))

    def reachable_cases(self, subject) -> Iterable[QaCase]:
        return self._ordered(self.reachable(subject))

    @staticmethod
    def _ordered(cases: 'QuerySet[QaCase]') -> Iterable[QaCase]:
        return (
            cases.select_related('marked_by', 'added_by', 'ticket__sprint__project', 'task__sprint__project', 'session')
            .prefetch_related('marks__marked_by', 'marks__evidence')
            .order_by('position', 'created_at')
        )

    def around(self, case: QaCase, subject) -> QaCaseAround:
        """The cases before and after this one, in the checklist of `subject` it was opened from, as the checklist is
        run: the ticket's own cases, then the regression checks, each in its order. Ids and titles only, read in one
        query."""
        rows = list(self.checklist_of(subject).order_by('position', 'created_at').values('id', 'title', 'kind'))
        rows.sort(key=lambda row: row['kind'] != QaCaseKind.TICKET)
        index = next(i for i, row in enumerate(rows) if row['id'] == case.pk)
        return QaCaseAround(
            previous=self._link(rows[index - 1]) if index > 0 else None,
            next=self._link(rows[index + 1]) if index + 1 < len(rows) else None,
            position=index + 1,
            total=len(rows),
        )

    @staticmethod
    def _link(row: dict) -> dict:
        return {'id': row['id'], 'title': row['title']}

    def progress(self, task: Task) -> QaProgress:
        """How the checklist stands. On Flow a pass made on an earlier commit of the ticket's pull request is not
        counted: the case is run again on the code as it is now."""
        cases = list(self.checklist_of(task).only('result', 'marked_on_sha'))
        head = self.counted_head(task)
        return QaProgress(
            total=len(cases),
            passed=sum(case.passed_on(head) for case in cases),
            failed=sum(case.result == QaCaseResult.FAILED for case in cases),
        )

    @staticmethod
    def counted_head(subject) -> str | None:
        """The commit a pass has to be on to count: on a Flow ticket, its pull request's head ('' with none). None
        anywhere else: any pass counts."""
        from apps.sprints.flow.services.flow_mode import FlowMode

        if not isinstance(subject, Task) or not FlowMode.applies(subject.sprint.project):
            return None
        pr = subject.linked_pull_request()
        return pr.head_sha if pr is not None else ''

    @classmethod
    def counted_head_of(cls, case: QaCase) -> str | None:
        """The commit the case's pass has to be on to count: on the checklist it counts on, its ticket's, a case a chat
        wrote for one included; a chat's own case's otherwise."""
        return cls.counted_head(case.task or case.ticket or case.session)

    @classmethod
    def as_known(cls, case: QaCase) -> str:
        """One case as the QA engineer is told it on a later round: whole,
        so it is not worked out again from the code, and how it went."""
        lines = [f'- [{case.kind}] {case.title}']
        if case.ticket_id:
            lines.append(f'  Checks: {case.ticket.code}')
        if case.where:
            lines.append(f'  Where: {case.where}')
        if case.steps:
            lines.append(f'  Steps: {" ".join(case.steps.split())}')
        if case.expected:
            lines.append(f'  Expected: {case.expected}')
        last = {QaCaseResult.PASSED: 'passed', QaCaseResult.FAILED: 'failed', QaCaseResult.UNTESTED: 'not run yet'}
        said = f': "{case.note}"' if case.result == QaCaseResult.FAILED and case.note else ''
        ran = last.get(case.result, case.result)
        if case.result == QaCaseResult.PASSED and not case.passed_on(cls.counted_head_of(case)):
            ran = 'passed on an earlier commit, so run it again'
        lines.append(f'  Last run: {ran}{said}')
        return '\n'.join(lines)

    @classmethod
    def as_listed(cls, case: QaCase) -> str:
        """One case as an agent is told it, with the id it is marked by."""
        return f'{cls.as_known(case)}\n  Id: {case.pk}'

    @transaction.atomic
    def write_round(self, run: TaskRun, drafts: Iterable['TestCaseDraft']) -> int:
        """The QA engineer's cases for this round, after the ones already
        there, written in `run`'s session. Answers with how many were added.

        Every result is cleared when the branch moved since the last round.
        A round asked for again with no new pushes changes no code, so what
        the developer has already tested stands.
        """
        task = subject_of(run)
        self._ensure_open(task)
        commit = self._pushed_commit(task)
        if self._moved_since_last_round(task, commit):
            self._clear_results(run)
        start = self._next_position(task)
        added = [
            QaCase(
                **runs_of(task),
                ticket=self._ticket_of(task, draft),
                run=run,
                source=QaCaseSource.AGENT,
                position=start + index,
                kind=draft.kind,
                title=draft.title,
                where=draft.where,
                steps=draft.steps,
                expected=draft.expected,
                why=draft.why,
                grounds=list(draft.grounds),
                commit_sha=commit,
            )
            for index, draft in enumerate(drafts)
        ]
        QaCase.objects.bulk_create(added)
        self._announce(task, *{case.ticket for case in added if case.ticket})
        return len(added)

    @staticmethod
    def _ticket_of(subject, draft: 'TestCaseDraft') -> Task | None:
        """The chat's ticket a case names; none for a ticket's own case, or one that names none."""
        if isinstance(subject, Task) or not draft.ticket:
            return None
        from apps.sprints.services.chats.session_tickets import SessionTickets

        return SessionTickets().ticket(subject, draft.ticket)

    @staticmethod
    def _clear_results(run: TaskRun) -> None:
        """Every result back to untested, with the round that cleared it in
        each case's history. The marks before it, and their evidence, stay."""
        tested = subject_of(run).qa_cases.exclude(result=QaCaseResult.UNTESTED)
        QaCaseMark.objects.bulk_create(
            QaCaseMark(case_id=pk, result=QaCaseResult.UNTESTED, cleared_by=run)
            for pk in tested.values_list('pk', flat=True)
        )
        tested.update(
            result=QaCaseResult.UNTESTED,
            note='',
            marked_by=None,
            marked_by_agent_slug='',
            marked_at=None,
            marked_on_sha='',
        )

    @staticmethod
    def _pushed_commit(task: Task) -> str:
        """The last commit pushed to the ticket's or the session's branch, or ''."""
        last = task.runs.exclude(commit_sha='').order_by('-updated_at').values_list('commit_sha', flat=True).first()
        return last or ''

    @staticmethod
    def _moved_since_last_round(task: Task, commit: str) -> bool:
        last = task.qa_cases.filter(source=QaCaseSource.AGENT).order_by('-created_at').first()
        return last is None or not last.commit_sha or last.commit_sha != commit

    def add(self, task: Task, *, title: str, steps: str = '', expected: str = '', user=None) -> QaCase:
        """A case a person adds to the checklist themselves."""
        self._ensure_open(task)
        title = title.strip()
        if not title:
            raise TaskMutationError('Say what the test case checks.')
        case = QaCase.objects.create(
            **runs_of(task),
            source=QaCaseSource.PERSON,
            added_by=user,
            position=self._next_position(task),
            title=title[:200],
            steps=steps.strip(),
            expected=expected.strip(),
        )
        self._announce(task)
        return case

    def mark(
        self,
        case: QaCase,
        *,
        result: str,
        note: str = '',
        upload_ids: Iterable = (),
        user=None,
        agent_slug: str = '',
        shot_ids: Iterable = (),
        shots_by=None,
        shots_for: str = '',
    ) -> QaCase:
        """Whether a case passed, kept in its history with who said so: a
        person, or the agent testing an automatic Test. A failure needs a
        note: it becomes what the teammate is told when the work goes back.
        `upload_ids` are a person's screenshots or recordings already in the
        bucket; `shot_ids` an agent's screenshots of the preview, uploaded as
        `shots_by` for the ticket or chat `shots_for`. Optional either way,
        kept with this mark for good."""
        from apps.uploads.enums import UploadPurpose

        from apps.sprints.services.chats.ticket_uploads import TicketUploads

        subject = subject_of(case)
        self._ensure_open(subject)
        if result not in QaCaseResult.values:
            raise TaskMutationError('A test case can be marked passed, failed or not tested.')
        note = note.strip()
        failed = result == QaCaseResult.FAILED
        if failed and not note:
            raise TaskMutationError('Say what went wrong, so it can be fixed.')
        upload_ids = [str(upload_id) for upload_id in upload_ids]
        tested = result != QaCaseResult.UNTESTED
        shot_ids = [str(shot_id) for shot_id in shot_ids]
        if not tested and (upload_ids or shot_ids):
            raise TaskMutationError('Evidence goes with a case marked passed or failed.')

        with transaction.atomic():
            uploads = TicketUploads.take(
                user=user,
                purpose=UploadPurpose.QA_EVIDENCE,
                owner_id=case.pk,
                upload_ids=upload_ids,
            )
            # The history records the action and who took it, even a reset to
            # untested; the case keeps where it stands now, from that entry.
            mark = QaCaseMark.objects.create(
                case=case,
                result=result,
                note=note if failed else '',
                marked_by=user,
                marked_by_agent_slug=agent_slug if tested else '',
            )
            case.result = mark.result
            case.note = mark.note
            case.marked_by = user if tested else None
            case.marked_by_agent_slug = mark.marked_by_agent_slug
            case.marked_at = mark.created_at if tested else None
            case.marked_on_sha = (self.counted_head_of(case) or '') if tested else ''
            case.save(
                update_fields=[
                    'result',
                    'note',
                    'marked_by',
                    'marked_by_agent_slug',
                    'marked_at',
                    'marked_on_sha',
                    'updated_at',
                ]
            )
            if shot_ids:
                uploads += TicketUploads.take(
                    user=shots_by,
                    purpose=UploadPurpose.PREVIEW_SHOT,
                    owner_id=shots_for,
                    upload_ids=shot_ids,
                )
            QaEvidenceStore().keep(mark, uploads)
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        for ticket in self._tickets_of(case):
            # The last case passing moves the ticket on to its design review, when it needs one.
            TaskStageRouter().after_qa(ticket)
        self._announce(subject, *self._tickets_of(case))
        return case

    def link(self, session, case_ids: Iterable[str], ticket: Task | None) -> int:
        """A chat's cases put on the checklist of one of its tickets, or taken off any ticket's when `ticket` is None.
        Answers with how many were found in the chat."""
        self._ensure_open(session)
        cases = list(session.qa_cases.filter(pk__in=list(case_ids)).select_related('ticket'))
        before = [case.ticket for case in cases if case.ticket is not None]
        QaCase.objects.filter(pk__in=[case.pk for case in cases]).update(ticket=ticket)
        self._announce(session, *before, *([ticket] if ticket else []))
        return len(cases)

    @staticmethod
    def _tickets_of(case: QaCase) -> list[Task]:
        """The tickets whose checklist the case is on: its own ticket, or the one a chat wrote it for."""
        return [ticket for ticket in (case.task, case.ticket) if ticket is not None]

    def drop_evidence(self, case: QaCase, evidence_id: str) -> None:
        """One file taken back off a marked case: only from the result that
        stands, since what earlier marks carried is the history."""
        self._ensure_open(subject_of(case))
        found = next((item for item in case.current_evidence() if str(item.pk) == str(evidence_id)), None)
        if found is None:
            raise TaskMutationError('That evidence is not on this test case.')
        QaEvidenceStore().discard(QaEvidence.objects.filter(pk=found.pk))
        self._announce(subject_of(case), *self._tickets_of(case))

    def gates(self, task: Task) -> bool:
        """Whether test cases decide when the ticket can be accepted: once
        anybody has written one, or on a teammate's ticket with QA on, where a
        person has to test what the teammate built. The owner accepts either way."""
        return self.requires_qa(task) or self.checklist_of(task).exists()

    def is_complete(self, task: Task) -> bool:
        """Every case written has passed, and at least one was written."""
        progress = self.progress(task)
        return progress.total > 0 and not progress.left

    @staticmethod
    def requires_qa(task: Task) -> bool:
        """A teammate's ticket on a project with QA on: it is not done until a person has tested it. On Flow every
        ticket is tested in Test, whatever the switch says. A project session's cases are its person's own checks:
        none are asked for."""
        from apps.sprints.flow.services.flow_mode import FlowMode
        from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute

        if not isinstance(task, Task):
            return False
        project = task.sprint.project
        if FlowMode.applies(project):
            return FlowStageRoute.tests_required(task)
        return project.qa_enabled and bool(task.assignee_agent_slug)

    @staticmethod
    def can_change(task: Task) -> bool:
        """Whether cases may be added or marked: not once the ticket is closed
        or its sprint archived, nor once a project session is deleted."""
        if not isinstance(task, Task):
            return is_open(task)
        return task.status not in CLOSED_STATUSES and task.sprint.status != SprintStatus.ARCHIVED

    def _ensure_open(self, task: Task) -> None:
        if not self.can_change(task):
            raise TaskMutationError('This work is closed, so its test cases are as they stand.')

    @staticmethod
    def _announce(*subjects) -> None:
        """The checklists changed: to their pages, and to their pull requests' QA checks. A case a chat wrote for a
        ticket is on both."""
        from apps.github.tasks import publish_qa_status

        from apps.sprints.services.live import TaskLive

        for subject in dict.fromkeys(subjects):
            TaskLive().publish_qa(subject)
            ids = live_of(subject)
            transaction.on_commit(lambda ids=ids: publish_qa_status.delay(**ids))

    def refusal_to_accept(self, task: Task) -> str:
        """Why the ticket may not be accepted yet, or '' when it may. Every
        case stands in the way, whoever wrote it and whether QA is on; with QA
        on, a ticket nobody wrote a case for is not tested at all."""
        progress = self.progress(task)
        if not progress.total and self.requires_qa(task):
            return 'Write at least one test case and test it before closing the ticket.'
        left = progress.left
        if not left:
            return ''
        return f'Test {left} more {"case" if left == 1 else "cases"} before closing the ticket.'

    @staticmethod
    def _next_position(task: Task) -> int:
        highest = task.qa_cases.aggregate(highest=Max('position'))['highest']
        return 0 if highest is None else highest + 1
