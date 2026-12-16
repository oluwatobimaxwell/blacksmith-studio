from .base import ChannelPolicy
from .call import CallChannelPolicy
from .conversation import ConversationChannelPolicy
from .deploy import DeployChannelPolicy
from .preview_runtime import PreviewRuntimeChannelPolicy
from .project import ProjectChannelPolicy
from .runtime import RuntimeChannelPolicy
from .user import UserChannelPolicy
from .workspace import WorkspaceChannelPolicy

POLICIES: dict[str, ChannelPolicy] = {
    policy.kind: policy
    for policy in (
        UserChannelPolicy(),
        ProjectChannelPolicy(),
        ConversationChannelPolicy(),
        CallChannelPolicy(),
        WorkspaceChannelPolicy(),
        DeployChannelPolicy(),
        RuntimeChannelPolicy(),
        PreviewRuntimeChannelPolicy(),
    )
}

__all__ = [
    'POLICIES',
    'CallChannelPolicy',
    'ChannelPolicy',
    'ConversationChannelPolicy',
    'DeployChannelPolicy',
    'PreviewRuntimeChannelPolicy',
    'ProjectChannelPolicy',
    'RuntimeChannelPolicy',
    'UserChannelPolicy',
    'WorkspaceChannelPolicy',
]
