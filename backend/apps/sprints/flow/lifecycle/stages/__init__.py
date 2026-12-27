"""Flow's stages, a folder each, and what they share. Importing this folder registers every stage class with
`StageRegistry`."""

from .base_stage import BaseStage
from .on_build import BuildStage
from .on_cancelled import CancelledStage
from .on_deploy import DeployStage
from .on_done import DoneStage
from .on_maintain import MaintainStage
from .on_plan import PlanStage
from .on_review import ReviewStage
from .on_specs import SpecsStage
from .on_test import TestStage
from .stage_registry import StageRegistry

__all__ = [
    'BaseStage',
    'BuildStage',
    'CancelledStage',
    'DeployStage',
    'DoneStage',
    'MaintainStage',
    'PlanStage',
    'ReviewStage',
    'SpecsStage',
    'StageRegistry',
    'TestStage',
]
