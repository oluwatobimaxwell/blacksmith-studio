"""`CodebaseFileService` — the repository, read for a browser.

The clone is already on disk at `/workspace/<project.id>`, and the web
container mounts that volume read-only, so a request can read it
without touching GitHub and without being able to write to it even by
mistake.

The reading itself is not new. `codebase_chat_tools` has done it for
agents for months, and everything about *safety* there is reused
verbatim: `resolve_within_root` is the traversal guard, `SKIP_DIRS` is
the list of directories nobody wants to see, and `CodebaseLocator`
holds the three reasons a codebase cannot be read at all.

What is not reused is the limits, and that is the whole reason this
exists beside `ListDirTool` and `ReadFileTool` rather than calling
them. Those are sized for a context window: 200 entries, 8,000
characters, and a truncation notice glued into the middle of the
source. A file cut off at 8,000 characters with `… [truncated]`
appended is the right answer for a model summarising it and the wrong
one for somebody reading it. Same primitives, different envelope.

Read-only, permanently. There is no write path here and the mount
would refuse one.
"""

from __future__ import annotations

import base64
import hashlib
import logging
from collections.abc import Iterable
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath

from apps.projects.models import Project
from apps.users.models import CustomUser

logger = logging.getLogger(__name__)

__all__ = [
    'CodebaseFileService',
    'CodebaseReadError',
    'DirEntry',
    'DirListing',
    'FileContent',
]

#: Generous next to the agents' 200, because a browser scrolls and a
#: context window does not. Still bounded: a directory with more than
#: this in it is a generated one somebody will not read by eye.
MAX_ENTRIES = 1_000

#: `CodeViewer` has no virtualisation — it builds a React node per
#: line and per token — so the ceiling that matters is not really the
#: file size, it is how much of it the browser has to lay out. Both
#: are checked because either alone lets the other through: minified
#: JavaScript is one enormous line, and a long CSV is five thousand
#: short ones.
MAX_BYTES = 250_000
MAX_LINES = 5_000

#: An image is not laid out line by line, so it may be bigger than text:
#: as big as GitHub sends inline, so a branch's images open as the
#: clone's do.
MAX_IMAGE_BYTES = 1_000_000

#: Images a browser draws, by extension, sent as base64 with their type.
#: SVG is not here: it is text, and the page renders it from its source.
IMAGE_TYPES = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.bmp': 'image/bmp',
    '.ico': 'image/x-icon',
}

#: Enough of the head to catch a null byte in anything that is not
#: text. Images, fonts and compiled output all fail inside the first
#: few hundred bytes; the rest is margin.
SNIFF_BYTES = 8_192


@dataclass(frozen=True)
class DirEntry:
    name: str
    #: `dir` or `file`, the same two words `ListDirTool` uses, so the
    #: frontend has one vocabulary across both surfaces.
    type: str
    size_bytes: int


@dataclass(frozen=True)
class DirListing:
    path: str
    entries: list[DirEntry] = field(default_factory=list)
    #: True when the directory held more than `MAX_ENTRIES`. The page
    #: says so rather than quietly showing a prefix.
    truncated: bool = False


@dataclass(frozen=True)
class FileContent:
    path: str
    #: The text, or for an image its bytes as base64.
    content: str
    size_bytes: int
    #: None for an image, which has no lines.
    lines: int
    #: `utf-8` for text, `base64` for an image.
    encoding: str = 'utf-8'
    #: The image's type, for an image; None for text.
    media_type: str | None = None
    #: The bytes' sha256: what a save names as the version it was edited from.
    sha: str = ''


class CodebaseReadError(Exception):
    """Something the reader can act on, or at least be told honestly.

    Carries `reason` as well as a message because the page branches on
    it: a repository that is not connected offers a different next
    step from a file that happens to be a PNG.
    """

    def __init__(self, reason: str, message: str) -> None:
        super().__init__(message)
        self.reason = reason
        self.message = message

    @property
    def payload(self) -> dict[str, str]:
        """The refusal as every codebase read answers it: the sentence, and the `code` the page branches on."""
        return {'detail': self.message, 'code': self.reason}


class CodebaseFileService:
    def list_dir(
        self, *, project: Project, user: CustomUser, path: str = '',
    ) -> DirListing:
        """One directory, dirs first then files, both by name.

        Not recursive on purpose. The page asks for a directory when
        somebody opens it, which keeps one request proportional to
        what they just clicked rather than to the size of the
        repository.
        """
        root = self.root(project=project, user=user)
        target = self._within(root, path)

        if not target.exists():
            raise CodebaseReadError(
                'not_found', 'There is nothing at that path.',
            )
        if not target.is_dir():
            raise CodebaseReadError(
                'not_a_directory', 'That path is a file, not a folder.',
            )

        try:
            children = [self._entry(c) for c in target.iterdir()]
        except OSError:
            logger.warning(
                'codebase: could not read %s for project %s',
                path or '.', project.pk,
            )
            raise CodebaseReadError(
                'read_error', 'That folder could not be read.',
            ) from None

        return self.listing(self._label(root, target), children)

    def read_file(
        self, *, project: Project, user: CustomUser, path: str,
    ) -> FileContent:
        """One file, whole, or a refusal saying why not.

        Whole rather than truncated: a viewer showing the first
        two-thirds of a file with no mark where it stops is worse than
        one that says the file is too big and offers GitHub. Refusing
        is honest; cutting is not.
        """
        root = self.root(project=project, user=user)
        target = self._within(root, path)

        if not target.exists():
            raise CodebaseReadError(
                'not_found', 'There is nothing at that path.',
            )
        if target.is_dir():
            raise CodebaseReadError(
                'is_a_directory', 'That path is a folder, not a file.',
            )

        self.require_shown_size(target.stat().st_size, path)
        try:
            data = target.read_bytes()
        except OSError:
            logger.warning(
                'codebase: could not read %s for project %s',
                path, project.pk,
            )
            raise CodebaseReadError(
                'read_error', 'That file could not be read.',
            ) from None

        return self.content(self._label(root, target), data)

    # ── what a browser is shown, wherever the files come from ──────

    @classmethod
    def listing_of(cls, files: Iterable[tuple[str, int]], parts: tuple[str, ...]) -> DirListing:
        """The folder at `parts` of a tree given as every file's path and size; refused when it holds nothing."""
        prefix = ''.join(f'{part}/' for part in parts)
        found: dict[str, DirEntry] = {}
        for path, size in files:
            if not path.startswith(prefix):
                continue
            name, nested, _ = path[len(prefix) :].partition('/')
            found[name] = (
                DirEntry(name=name, type='dir', size_bytes=0) if nested else DirEntry(name=name, type='file', size_bytes=size)
            )
        if parts and not found:
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        return cls.listing('/'.join(parts), list(found.values()))

    @classmethod
    def listing(cls, path: str, entries: list[DirEntry]) -> DirListing:
        """One directory as the page shows it: the directories nobody
        scrolls left out, dirs first then files, both by name, and no
        more than `MAX_ENTRIES` of them. Dotfiles stay: `.github`,
        `.env.example` and `.gitignore` are project files somebody may
        need to read, and only committed files are there to see."""
        hidden = cls.hidden_dirs()
        shown = sorted(
            (e for e in entries if not (e.type == 'dir' and e.name in hidden)),
            key=lambda e: (e.type != 'dir', e.name.lower()),
        )
        return DirListing(path=path, entries=shown[:MAX_ENTRIES], truncated=len(shown) > MAX_ENTRIES)

    @staticmethod
    def image_type(path: str) -> str | None:
        """The media type of an image the page can draw, by the file's extension; None for anything else."""
        return IMAGE_TYPES.get(PurePosixPath(path).suffix.lower())

    @classmethod
    def require_shown_size(cls, size: int, path: str = '') -> None:
        """Refuses a file too big to lay out, before it is read. An image may be bigger than text."""
        if size > (MAX_IMAGE_BYTES if cls.image_type(path) else MAX_BYTES):
            raise CodebaseReadError(
                'too_large',
                'This file is too big to show here. Open it on GitHub.',
            )

    @classmethod
    def content(cls, path: str, data: bytes) -> FileContent:
        """One file's bytes as the page shows them, whole, or a refusal
        saying why not. An image comes as base64 with its type, for the
        page to draw."""
        cls.require_shown_size(len(data), path)
        media_type = cls.image_type(path)
        if media_type:
            encoded = base64.b64encode(data).decode('ascii')
            return FileContent(path=path, content=encoded, size_bytes=len(data), lines=0, encoding='base64', media_type=media_type, sha=cls.sha(data))
        if b'\x00' in data[:SNIFF_BYTES]:
            raise CodebaseReadError(
                'binary',
                'This is not a text file, so there is nothing to show.',
            )
        content = data.decode('utf-8', errors='replace')
        lines = content.count('\n') + 1
        if lines > MAX_LINES:
            raise CodebaseReadError(
                'too_long',
                'This file has too many lines to show here. Open it on '
                'GitHub.',
            )
        return FileContent(path=path, content=content, size_bytes=len(data), lines=lines, sha=cls.sha(data))

    @staticmethod
    def sha(data: bytes) -> str:
        """A file's version, as a save names the one it was edited from."""
        return hashlib.sha256(data).hexdigest()

    @classmethod
    def hides(cls, parts: tuple[str, ...], *, is_dir: bool) -> bool:
        """Whether a path, as its parts from the repository root, runs
        through a directory this does not show. See `_is_hidden`."""
        hidden = cls.hidden_dirs()
        if not parts:
            return False
        if any(part in hidden for part in parts[:-1]):
            return True
        return is_dir and parts[-1] in hidden

    # ── internals ──────────────────────────────────────────────────

    @staticmethod
    def root(*, project: Project, user: CustomUser) -> Path:
        """The clone, or the reason there is not one.

        Through `CodebaseLocator` rather than joining the path here,
        because it owns three answers this would otherwise have to
        repeat and keep in step: no repository, no App installed, and
        not cloned yet — the last of which also asks for the clone on
        the way past, so a first visit starts the build that makes the
        second one work.
        """
        from apps.projects.services.codebase_locator import CodebaseLocator
        from apps.projects.services.codebase_unavailable import CodebaseUnavailable

        resolved = CodebaseLocator.resolve(project)
        if isinstance(resolved, CodebaseUnavailable):
            raise CodebaseReadError(resolved.reason, resolved.message)
        return resolved

    @classmethod
    def _within(cls, root: Path, raw: str | None) -> Path:
        """The traversal guard, and the only way a path from a request
        becomes a path on disk."""
        from apps.projects.services.codebase_paths import CodebasePaths

        target = CodebasePaths.within(root, (raw or '').strip().lstrip('/'))
        if target is None:
            raise CodebaseReadError(
                'outside_repository',
                'That path is not inside this repository.',
            )
        if cls._is_hidden(root, target):
            raise CodebaseReadError(
                'not_found', 'There is nothing at that path.',
            )
        return target

    @classmethod
    def _is_hidden(cls, root: Path, target: Path) -> bool:
        """Whether the path runs through a directory this does not show.

        Enforced on the way in rather than only on the way out, which
        is the whole point of it being here. Leaving a directory out
        of a listing hides it from somebody scrolling; it does not
        hide it from somebody typing, and `.git/config` is a guessable
        path holding a live GitHub installation token. A listing
        filter alone is a curtain, not a lock.

        Answers `not_found` rather than a refusal of its own: the
        browser has no business knowing the difference, and neither
        does anybody probing.
        """
        try:
            parts = target.relative_to(root).parts
        except ValueError:
            return False
        return cls.hides(parts, is_dir=target.is_dir())

    @staticmethod
    def _label(root: Path, path: Path) -> str:
        from apps.projects.services.codebase_paths import CodebasePaths

        label = CodebasePaths.label(root, path)
        return '' if label == '.' else label

    @staticmethod
    def hidden_dirs() -> frozenset[str]:
        """Directories a person browsing does not want, which is not
        the same set an agent does not want.

        Derived from the agents' `SKIP_DIRS` rather than copied, so a
        directory added there is hidden here too, with two deliberate
        differences.

        `static` comes back. For an agent it is output to skip past;
        in a Django project it is where the apprentice's own CSS and
        images live, and a codebase explorer that cannot show somebody
        their own stylesheet is broken.

        `.git` can never come back, and that is the one entry here
        that is not a matter of taste. The remote is stored without
        its credential now (`RemoteAuth`), but `.git` is the one place
        a credential would land if that ever regressed. It is already
        in `SKIP_DIRS`; it is named again because the cost of it being
        dropped from that list one day is a token on screen.
        """
        from apps.projects.services.codebase_paths import CodebasePaths

        return (CodebasePaths.SKIP_DIRS - {'static'}) | {'.git'}

    @staticmethod
    def _entry(child: Path) -> DirEntry:
        is_dir = child.is_dir()
        return DirEntry(
            name=child.name,
            type='dir' if is_dir else 'file',
            size_bytes=0 if is_dir else child.stat().st_size,
        )
