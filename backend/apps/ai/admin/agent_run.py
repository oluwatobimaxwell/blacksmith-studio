from django.contrib import admin

from apps.ai.models import AgentRun


@admin.register(AgentRun)
class AgentRunAdmin(admin.ModelAdmin):
    list_display = ('agent_slug', 'conversation', 'status', 'total_input_tokens',
                    'total_output_tokens', 'created_at')
    list_filter = ('agent_slug', 'status')
