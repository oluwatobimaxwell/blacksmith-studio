"""What the CLI can be asked to write, on the wire.

Served rather than written out on the client. `ScaffoldSpec` reads its
lists off `blacksmith init`, and a second copy in TypeScript drifts the
day the CLI grows a framework — the copy that drifts being the one that
offers something the CLI stops and asks about, which is a run that
writes nothing and reports success.

Plain serializers, because none of this is a row: it is the CLI's own
vocabulary, said in words a reader can pick between.
"""

from __future__ import annotations

from rest_framework import serializers

from apps.scaffolds.serializers.project_shape import ProjectShapeSerializer
from apps.scaffolds.serializers.stack_option import StackOptionSerializer

__all__ = ['ScaffoldOptionsSerializer']


class ScaffoldOptionsSerializer(serializers.Serializer):
    """Everything the two pickers are built from.

    Picking neither half is a real answer, and the one that matches no
    shape: nothing gets written, which is what somebody who would
    rather start their repository themselves is saying.
    """

    project_types = ProjectShapeSerializer(many=True)
    backend_frameworks = StackOptionSerializer(many=True)
    frontend_frameworks = StackOptionSerializer(many=True)
