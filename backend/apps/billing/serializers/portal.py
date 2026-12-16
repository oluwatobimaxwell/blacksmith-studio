from rest_framework import serializers


class PortalSessionRequestSerializer(serializers.Serializer):
    SUBJECT_KIND_CHOICES = (('user', 'user'), ('organization', 'organization'))

    subject_kind = serializers.ChoiceField(choices=SUBJECT_KIND_CHOICES, default='user')
    subject_id = serializers.UUIDField(required=False, allow_null=True)
    return_path = serializers.CharField()

    def validate(self, attrs):
        if attrs['subject_kind'] == 'organization' and not attrs.get('subject_id'):
            raise serializers.ValidationError({
                'subject_id': 'Required when subject_kind="organization".',
            })
        return attrs


class PortalSessionResponseSerializer(serializers.Serializer):
    url = serializers.URLField()


class AcademyBillingEmailUpdateSerializer(serializers.Serializer):
    email = serializers.EmailField()
