from django.db import models


class ProjectSessionKind(models.TextChoices):
    """What a chat with no ticket is about: deploying the project, in Infrastructures; its code, in the codebase studio;
    its documentation, in Docs; or fixing what its scans found, in the Security center. `agent` is all of them in one
    chat that follows the person around the app, told the page each message is sent from; the others are kept for the
    chats already had in them."""

    DEVOPS = 'devops', 'DevOps'
    CODE = 'code', 'Code'
    DOCS = 'docs', 'Docs'
    SECURITY = 'security', 'Security'
    AGENT = 'agent', 'Agent'

    @classmethod
    def is_managers_only(cls, kind: str) -> bool:
        """A chat for acting on what only a manager may change: the project's servers, or its security findings. Every
        other kind is for everyone on the project, its agent's tools still checked against the person."""
        return kind in (cls.DEVOPS, cls.SECURITY)
