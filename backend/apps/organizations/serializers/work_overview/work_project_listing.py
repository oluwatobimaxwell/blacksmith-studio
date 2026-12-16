"""One project on the Projects page: as the overview shows it, and whether it is archived, still being set up, and
whether the reader is on it."""

from __future__ import annotations

from rest_framework import serializers

from apps.projects.models import ProjectStatus

from apps.organizations.serializers.work_overview.work_project import WorkProjectSerializer


class WorkProjectListingSerializer(WorkProjectSerializer):
    status = serializers.ChoiceField(choices=ProjectStatus.choices)
    setup_complete = serializers.BooleanField()
    #: The reader opens it rather than its roster: they are on it, or it is in a team workspace they own.
    is_member = serializers.BooleanField()
