"""`PreviewSeen` — what the browser showed of a preview after an agent's steps, as the agent is told it."""

from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['PreviewSeen']


@dataclass(frozen=True)
class PreviewSeen:
    png: bytes | None = None
    shot: str = ''
    url: str = ''
    title: str = ''
    text: str = ''
    problems: list[str] = field(default_factory=list)
    failed: dict | None = None
    refusal: str = ''

    @property
    def failure(self) -> str:
        return f"Step {self.failed.get('step')} failed: {self.failed.get('reason')}" if self.failed else ''

    def card(self) -> dict:
        """Where the visit ended, the step that failed and the screenshot kept, for the card the developer watches it
        on."""
        return {'address': self.url, 'failed': self.failure, 'shot': self.shot}

    def words(self) -> str:
        if self.png is None:
            return self.refusal
        lines = [f'At {self.url}' + (f' ("{self.title}")' if self.title else '') + '.']
        lines.append(self.failure or 'Every step was taken.')
        if self.shot:
            lines.append(f'Screenshot id: {self.shot}')
        if self.problems:
            lines.append('The page logged errors:\n' + '\n'.join(f'- {problem}' for problem in self.problems))
        lines.append(f'Text on the page:\n{self.text}' if self.text.strip() else 'The page shows no text.')
        return '\n\n'.join(lines)
