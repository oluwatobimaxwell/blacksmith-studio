"""`BranchReading` — one read-only agent session standing at a branch."""

from __future__ import annotations

import logging
from typing import Any, Callable, Iterator

from services.developer.sessions import AgentSession
from services.developer.spend import Spend

__all__ = ['BranchReading']

logger = logging.getLogger(__name__)

#: Builds the run's `done` event from the agent's answer, or from a refusal.
Done = Callable[..., dict[str, Any]]


class BranchReading:
    """The agent in a ground standing at the branch, so every file it opens
    is the changed one. Closes the ground when the session ends."""

    def __init__(self, ground: Any, spend: Spend, session: AgentSession | None = None) -> None:
        self._ground = ground
        self._spend = spend
        self._session = session

    def answer(self, branch: str, *, prompt: str, schema: dict, done: Done) -> Iterator[dict[str, Any]]:
        """One event per step, ending in the `done` that `done` builds.

        Every ending is a `done`, never an exception: a step that raises
        leaves its run showing as running with nothing behind it. No free
        machine is `busy`, so the step waits and is asked again.
        """
        from services.developer.container import NotYet, RepoAccessRefused

        try:
            with self._ground.at(f'origin/{branch}') as stand:
                if not stand.at_ref:
                    # Reading the default branch instead would describe or test
                    # code the change never touched, and nothing would say so.
                    yield done(None, f'The branch {branch} could not be opened to read the change.')
                    return
                for event in stand.agent.watch(
                    cwd=stand.cwd, prompt=prompt, schema=schema, session=self._session, **self._spend.kwargs,
                ):
                    if event.get('kind') != 'done':
                        yield event
                        continue
                    yield done(event.get('structured'))
                    return
            yield done(None)
        except NotYet as exc:
            yield done(None, exc.WAITING, busy=True)
        except RepoAccessRefused:
            logger.warning('developer: GitHub refused the repository', exc_info=True)
            yield done(None, RepoAccessRefused.ADVICE)
        except Exception:
            logger.exception('developer: the session in the ticket\'s sandbox failed')
            yield done(None, 'The ticket\'s sandbox could not be used for this. Try again in a moment.')
        finally:
            self._ground.close()
