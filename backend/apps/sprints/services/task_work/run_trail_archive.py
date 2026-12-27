"""`RunTrailArchive` — a run's steps, read from wherever they are kept."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import TaskRun, TaskRunTrail
from utils.storable_text import StorableText

__all__ = ['RunTrailArchive']


class RunTrailArchive:
    """While a run works its steps are kept in Redis, which the socket and a
    tab opened mid-run read, and which forgets them within hours. As the run
    ends they are moved into its `TaskRunTrail`. Reads go to that first, and
    to Redis only for a run that has none yet: one still working."""

    def live(self, run_id: Any) -> list[dict]:
        """The steps Redis holds for the run, oldest first."""
        from services.developer.progress import RunTrail

        return [step.as_dict() for step in RunTrail().for_key(run_id)]

    def keep(self, run: TaskRun) -> bool:
        """Move the run's steps from Redis into the database, and drop them
        from Redis once that commits. Answers whether there were any: an
        unreachable Redis leaves what was kept before as it was. Kept as
        Postgres can store it: a printed binary file's NULs are dropped."""
        from django.db import transaction

        from services.developer.progress import RunTrail

        steps = self.live(run.pk)
        if not steps:
            return False
        trail = RunTrail()
        outputs, files = trail.outputs(run.pk), trail.files(run.pk)
        kept = TaskRunTrail.objects.filter(run=run).first()
        if kept is not None:
            # A run marked again after it ended (a stop the worker then
            # settles, a sweep a slow worker outlives) adds what came since
            # to what was kept, rather than replacing it.
            steps = self._merged(kept.steps, steps)
            outputs, files = {**kept.outputs, **outputs}, {**kept.files, **files}
        refs = {step.get('ref') for step in steps if step.get('ref')}
        TaskRunTrail.objects.update_or_create(run=run, defaults=StorableText.within({
            'steps': steps,
            'outputs': {ref: text for ref, text in outputs.items() if ref in refs},
            'files': {ref: change for ref, change in files.items() if ref in refs},
        }))
        transaction.on_commit(lambda: self._forget(run.pk))
        return True

    def steps(self, run: TaskRun) -> list[dict]:
        """Every step kept for the run, oldest first. Read without the
        row's outputs and files, which can be many times its steps, unless
        the caller already loaded the row."""
        if 'kept_trail' in run._state.fields_cache:
            kept = run._state.fields_cache['kept_trail']
            return list(kept.steps) if kept is not None else self.live(run.pk)
        steps = TaskRunTrail.objects.filter(run_id=run.pk).values_list('steps', flat=True).first()
        return list(steps) if steps is not None else self.live(run.pk)

    @staticmethod
    def _merged(kept: list[dict], later: list[dict]) -> list[dict]:
        by_seq = {step.get('seq'): step for step in [*kept, *later]}
        return [by_seq[seq] for seq in sorted(by_seq, key=lambda seq: seq or 0)]

    def output(self, run: TaskRun, ref: str) -> str:
        """What the command at step `ref` wrote: all of it once it finished,
        what it has written so far while it runs."""
        from services.developer.progress import RunTrail

        try:
            return str(run.kept_trail.outputs.get(ref) or '')
        except TaskRunTrail.DoesNotExist:
            return RunTrail().outputs(run.pk).get(ref, '')

    def file(self, run: TaskRun, ref: str) -> dict | None:
        """The file the edit at step `ref` left, read back from its sandbox,
        or None for a step that kept none: one from before files were kept,
        or from a run that wrote outside a sandbox."""
        from services.developer.progress import RunTrail

        try:
            return run.kept_trail.files.get(ref)
        except TaskRunTrail.DoesNotExist:
            return RunTrail().files(run.pk).get(ref)

    def said(self, run: TaskRun, last: int) -> list[str]:
        """The last `last` things the run's agent said, in its own words."""
        from services.developer.progress.trail import SAID

        return [step['line'] for step in self.steps(run) if step.get('kind') == SAID][-last:]

    @staticmethod
    def _forget(run_id: Any) -> None:
        from services.developer.progress import RunTrail

        RunTrail().clear(run_id)
