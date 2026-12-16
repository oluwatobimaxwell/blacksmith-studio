from django.contrib import admin

from apps.github.models import PullRequest

__all__ = ['PullRequestAdmin']


@admin.register(PullRequest)
class PullRequestAdmin(admin.ModelAdmin):
    list_display = (
        'pr_number', 'project', 'task', 'status', 'head_branch',
        'head_sha', 'opened_at',
    )
    list_filter = ('status',)
    search_fields = ('project__name', 'repo_full_name', 'head_branch')
    ordering = ('-opened_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')
