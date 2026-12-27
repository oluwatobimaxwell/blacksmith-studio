"""What Flow asked a stage's agent in a ticket's chat, as the chat shows it in place of the brief it sent."""

from __future__ import annotations

from rest_framework import serializers


class FlowAskedSerializer(serializers.Serializer):
    #: The ticket's stage when it asked.
    stage = serializers.CharField()
    #: The agent it asked, by slug.
    agent = serializers.CharField()
    #: What the agent is to Flow, in a word: the planner, the reviewer, the tester.
    role = serializers.CharField()
    #: What it asked the agent to do, in a sentence.
    asked = serializers.CharField()
    #: Sent to the chat's own agent, to tell the person how a stage agent's part ended: not a stage agent's work.
    reports = serializers.BooleanField(default=False)
