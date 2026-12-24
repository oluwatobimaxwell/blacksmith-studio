"""What a ticket needs to enter Build, one rule per file."""

from .dependencies_finished import DependenciesFinished
from .has_owner import HasOwner
from .owner_has_share import OwnerHasShare
from .spec_approved import SpecApproved

__all__ = ['DependenciesFinished', 'HasOwner', 'OwnerHasShare', 'SpecApproved']
