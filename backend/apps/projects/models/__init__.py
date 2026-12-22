"""Public model surface for the projects app.

Importing from `apps.projects.models` keeps every existing call site
working — the package re-exports the same names that used to live on
the single-file `models.py`.
"""

from .artifact_suggestion import ArtifactSuggestion
from .artifact_thread import ArtifactThread
from .document import (
    DOCUMENT_KIND_ORDER,
    MULTI_INSTANCE_KINDS,
    DocumentKind,
    ProjectDocument,
    ProjectDocumentQuerySet,
)
from .document_read_receipt import ProjectDocumentReadReceipt
from .enums import (
    ArtifactSuggestionStatus,
    ArtifactThreadStatus,
    ContentOrigin,
    DeliveryMode,
    DocumentFont,
    DocumentFormat,
)
from .note import (
    NoteIntent,
    NoteSource,
    NoteState,
    ProjectNote,
)
from .project import (
    DEFAULT_ARCHETYPE,
    OPEN_TRACKS,
    PROJECT_CODE_REGEX,
    PROJECT_CODE_VALIDATOR,
    TEAM_ARCHETYPE,
    Archetype,
    Project,
    ProjectMode,
    ProjectStatus,
    QaPerformer,
    SetupPath,
    SetupStatus,
    SetupStep,
    Specialization,
    project_choices,
    project_specializations,
)
from .project_arc import MAX_ARC_CHARS, MIN_ARC_CHARS, ProjectArc
from .project_briefing import ProjectBriefing
from .project_codebase_snapshot import (
    ProjectCodebaseSnapshot,
    SnapshotStatus,
)
from .project_membership import ProjectMembership
from .project_template import ProjectTemplate

__all__ = [
    'ArtifactSuggestion',
    'ArtifactSuggestionStatus',
    'ArtifactThread',
    'ArtifactThreadStatus',
    'ContentOrigin',
    'DeliveryMode',
    'DocumentFormat',
    'DOCUMENT_KIND_ORDER',
    'MULTI_INSTANCE_KINDS',
    'PROJECT_CODE_REGEX',
    'PROJECT_CODE_VALIDATOR',
    'Archetype',
    'DEFAULT_ARCHETYPE',
    'TEAM_ARCHETYPE',
    'DocumentKind',
    'NoteIntent',
    'NoteSource',
    'NoteState',
    'Project',
    'ProjectArc',
    'MAX_ARC_CHARS',
    'MIN_ARC_CHARS',
    'ProjectCodebaseSnapshot',
    'ProjectDocument',
    'ProjectDocumentQuerySet',
    'ProjectDocumentReadReceipt',
    'ProjectBriefing',
    'ProjectMembership',
    'ProjectMode',
    'ProjectNote',
    'ProjectStatus',
    'ProjectTemplate',
    'QaPerformer',
    'SetupPath',
    'SetupStatus',
    'SetupStep',
    'OPEN_TRACKS',
    'Specialization',
    'project_choices',
    'project_specializations',
    'SnapshotStatus',
]
