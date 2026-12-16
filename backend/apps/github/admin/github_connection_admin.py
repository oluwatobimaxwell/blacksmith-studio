from django.contrib import admin

from apps.github.models import GithubConnection

__all__ = ['GithubConnectionAdmin']


@admin.register(GithubConnection)
class GithubConnectionAdmin(admin.ModelAdmin):
    list_display = ('github_username', 'user', 'github_user_id', 'created_at')
    search_fields = ('github_username', 'user__email')
    readonly_fields = ('access_token', 'created_at', 'updated_at')
