from __future__ import annotations

from apps.sprints.models import TaskStatus


class FlowStages:
    """Flow's columns, one status each, and the order work moves through them. A Flow ticket uses these and the
    statuses both modes share: draft, done and cancelled.

    Maintain sits outside the order: a watcher raises a ticket into it, and triage takes it to Plan.
    """

    ORDER: tuple[str, ...] = (
        TaskStatus.BACKLOG,
        TaskStatus.PLAN,
        TaskStatus.SPECS,
        TaskStatus.BUILD,
        TaskStatus.REVIEW,
        TaskStatus.TEST,
        TaskStatus.DEPLOY,
        TaskStatus.DONE,
    )
    #: The statuses only a Flow board has.
    FLOW_ONLY: tuple[str, ...] = (
        TaskStatus.BACKLOG,
        TaskStatus.PLAN,
        TaskStatus.SPECS,
        TaskStatus.BUILD,
        TaskStatus.REVIEW,
        TaskStatus.TEST,
        TaskStatus.DEPLOY,
        TaskStatus.MAINTAIN,
    )
    #: Every status a Flow ticket may take.
    ON_FLOW: tuple[str, ...] = (*FLOW_ONLY, TaskStatus.DONE, TaskStatus.DRAFT, TaskStatus.CANCELLED)
    #: The stages with a limit, and how many each person on the project may have in them.
    PER_PERSON: dict[str, int] = {
        TaskStatus.PLAN: 1,
        TaskStatus.SPECS: 1,
        TaskStatus.BUILD: 2,
        TaskStatus.REVIEW: 2,
        TaskStatus.TEST: 2,
        TaskStatus.DEPLOY: 2,
    }
    #: Where nothing is built yet: the intent and spec are written here, and a watcher's ticket is triaged.
    BEFORE_BUILD: tuple[str, ...] = (TaskStatus.BACKLOG, TaskStatus.PLAN, TaskStatus.SPECS, TaskStatus.MAINTAIN)
    #: The checks after Build, where the code waits on its review, its test cases, then its merge. More work found in
    #: any of them sends the ticket back to Build.
    CHECKS: tuple[str, ...] = (TaskStatus.REVIEW, TaskStatus.TEST, TaskStatus.DEPLOY)
    #: Where code may be written: Build and the checks after it, and Done for a follow-up (a merged pull request is
    #: refused on its own).
    CODE_WORK: tuple[str, ...] = (TaskStatus.BUILD, *CHECKS, TaskStatus.DONE)

    #: How far back Done goes on the board.
    DONE_DAYS = 14

    @classmethod
    def next_of(cls, stage: str) -> str | None:
        """The stage after this one, or None after Done and outside the order."""
        if stage not in cls.ORDER or stage == cls.ORDER[-1]:
            return None
        return cls.ORDER[cls.ORDER.index(stage) + 1]

    @classmethod
    def is_back(cls, from_status: str, to_status: str) -> bool:
        """Work going back to an earlier stage. Flow's own send-backs get in however full it is (`OverLimit`)."""
        if from_status not in cls.ORDER or to_status not in cls.ORDER:
            return False
        return cls.ORDER.index(to_status) < cls.ORDER.index(from_status)
