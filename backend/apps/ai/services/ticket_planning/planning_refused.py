__all__ = ['PlanningRefused']


class PlanningRefused(Exception):
    """No plan, and a sentence saying why that whoever asked can act on."""
