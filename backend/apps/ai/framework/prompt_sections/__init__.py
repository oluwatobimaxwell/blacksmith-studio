"""Composable system-prompt sections.

A `PromptSection` is one block of the agent's system prompt. Each
section knows when it applies (returning '' to opt out, e.g. memory
blocks on chat). `BaseAgent.build_system_prompt` is just a list of
sections rendered and joined.

Sections are grouped by concern across this package; the public
surface stays flat so callers do `from .prompt_sections import …`
exactly as before.
"""

from .active_sprint import ActiveSprintSection
from .base import PromptSection, user_first_name
from .channel import ChannelTopicSection
from .work_subject import WorkSubjectSection
from .chat import ChatToolUseSection
from .studio_modes import StudioModesSection
from .clock import CurrentTimeSection
from .human_teammates import HumanTeammatesSection
from .persona import PersonaHeaderSection, RolePromptSection
from .project import ProjectContextSection, ProjectDocsSection
from .project_facts import project_facts
from .stance import AgentStanceSection
from .task_order import TaskOrderSection
from .user import UserContextSection
from .workspace import WorkspaceContextSection

__all__ = [
    'ActiveSprintSection',
    'TaskOrderSection',
    'AgentStanceSection',
    'ChannelTopicSection',
    'WorkSubjectSection',
    'ChatToolUseSection',
    'StudioModesSection',
    'CurrentTimeSection',
    'HumanTeammatesSection',
    'PersonaHeaderSection',
    'ProjectContextSection',
    'ProjectDocsSection',
    'PromptSection',
    'RolePromptSection',
    'UserContextSection',
    'WorkspaceContextSection',
    'project_facts',
    'user_first_name',
]
