from django.db import models


class AgentSlug(models.TextChoices):
    """Stable agent ids for the data layer (DB columns, migrations,
    constants). The label is the ROLE TAG only — NOT the agent's name.
    Display copy composes `<persona name> (<tag>)` via
    `agent_display_label`, so the name lives in exactly one place (the
    persona) and a rename never touches this enum."""

    ADAEZE = 'adaeze', 'EM'
    MAYA = 'maya', 'TL'
    LARS = 'lars', 'Staff'
    TUNDE = 'tunde', 'Senior Backend'
    RAVI = 'ravi', 'Senior Frontend'
    ROSA = 'rosa', 'Senior Database'
    NALEDI = 'naledi', 'PM'
    MEI = 'mei', 'Designer'
    YUSUF = 'yusuf', 'DevOps'
    ALEKS = 'aleks', 'Security'
    FARAH = 'farah', 'QA'
    CLAIRE = 'claire', 'Talent partner'
    #: Blacksmith Studio's own agent (`studio.agent`), apart from the Experience team above.
    AGENT = 'agent', 'Agent'
