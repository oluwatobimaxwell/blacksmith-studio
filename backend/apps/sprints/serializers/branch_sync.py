from rest_framework import serializers

__all__ = ['BranchStateSerializer', 'BranchSyncSerializer']


class BranchStateSerializer(serializers.Serializer):
    head = serializers.CharField()
    uncommitted = serializers.IntegerField(help_text='Files changed on the machine and not committed.')
    ahead = serializers.IntegerField(help_text='Commits on the machine that GitHub does not have.')
    behind = serializers.IntegerField(help_text='Commits on GitHub that the machine does not have.')
    on_github = serializers.BooleanField(help_text='Whether GitHub has the branch at all.')
    fetched = serializers.BooleanField(help_text='Whether GitHub answered when it was read.')
    on_branch = serializers.BooleanField(help_text="Whether the machine is on the work's branch.")


class BranchSyncSerializer(serializers.Serializer):
    """The ticket's or the session's machine against its branch on GitHub, as last read in the machine. No `sandbox_id`: no machine
    is running. No `state`: it has not been read yet."""

    task_id = serializers.UUIDField(allow_null=True, help_text="The ticket's; null for a project session's.")
    session_id = serializers.UUIDField(allow_null=True, help_text="The project session's; null for a ticket's.")
    sandbox_id = serializers.UUIDField(allow_null=True)
    branch = serializers.CharField()
    state = BranchStateSerializer(allow_null=True)
    checked_at = serializers.DateTimeField(allow_null=True)
    error = serializers.CharField(allow_blank=True, help_text='Why the last sync could not finish, said once.')
