"""A Flow ticket's life as a state machine: every move goes through `FlowMover`, which runs the rules of the stage
entered and the actions of the stages crossed. Each stage is one class in `stages/`, with its own rules and actions."""

from . import stages

__all__ = ['stages']
