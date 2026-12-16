"""`RunMode` — what the agent is allowed to do on one run.

There are three. A reading run is over a checkout it must not change:
that is every codebase question, every study, every review. A writing
run is over one throwaway tree that exists to be changed, and over
nothing else. A sandboxed run is a writing run in a container of its
own, which holds nothing but that tree: there the agent has a whole
shell, because the container is the boundary rather than the tool list.

The three parts are one object rather than three arguments because
they are one decision. The tool list is what the CLI enforces, the
prompt is what the agent believes, and the turn budget is a number the
prompt quotes out loud — let them drift and you get a run told it may
write while the allowlist still refuses, which spends a turn per
refusal and never says why. That exact drift is what this file exists
to prevent, and it is not hypothetical: it is what the first
implementation run did for four minutes before giving up.
"""
from __future__ import annotations

from dataclasses import dataclass, replace

__all__ = ['RunMode']


@dataclass(frozen=True)
class RunMode:
    #: For the log, so a line says which set of hands was on the run.
    name: str
    #: Exactly what the CLI will allow. Anything absent is denied,
    #: including a tool a skill reaches for.
    tools: tuple[str, ...]
    #: Already formatted, with the turn budget filled in.
    system_prompt: str
    max_turns: int
    #: How hard it thinks. Per run rather than per container: reading
    #: a change and writing one are not the same job, and charging
    #: both at the dearer rate was a decision nobody made.
    effort: str
    #: Added to the CLI's environment on this mode's runs.
    env: tuple[tuple[str, str], ...] = ()
    #: The prompt before its budget was written in, so a run given a budget of its own is told that one.
    prompt_template: str = ''
    #: The most a run may be given (`with_turns`): its own budget, unless a caller asks for more.
    turns_ceiling: int = 0

    @classmethod
    def build(
        cls, *, name: str, tools: tuple[str, ...],
        prompt: str, max_turns: int, effort: str,
        env: tuple[tuple[str, str], ...] = (), turns_ceiling: int = 0,
    ) -> 'RunMode':
        """`prompt` carries a `{max_turns}` the budget is written into,
        which is the one place the two are allowed to meet."""
        return cls(
            name=name,
            tools=tools,
            system_prompt=prompt.format(max_turns=max_turns),
            max_turns=max_turns,
            effort=effort,
            env=env,
            prompt_template=prompt,
            turns_ceiling=max(turns_ceiling, max_turns),
        )

    def with_turns(self, turns: int | None) -> 'RunMode':
        """The same hands with a budget a caller sized to the job: never below the mode's own, never above its
        ceiling, and written into the prompt as before."""
        if not turns or turns <= self.max_turns:
            return self
        budget = min(turns, self.turns_ceiling)
        return replace(self, max_turns=budget, system_prompt=self.prompt_template.format(max_turns=budget))
