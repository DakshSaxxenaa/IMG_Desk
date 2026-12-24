from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Incident, IncidentUpdate
from .serializers import IncidentSerializer, IncidentUpdateSerializer


class IncidentViewSet(viewsets.ModelViewSet):
    queryset = (
        Incident.objects.select_related("issue", "acknowledged_by")
        .prefetch_related("updates__author")
        .order_by("-created_at")
    )
    serializer_class = IncidentSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=True, methods=["post"])
    def acknowledge(self, request, pk=None):
        incident = self.get_object()
        if not incident.acknowledged_at:
            incident.acknowledged_at = timezone.now()
            incident.acknowledged_by = request.user
            incident.save(update_fields=["acknowledged_at", "acknowledged_by"])
            IncidentUpdate.objects.create(
                incident=incident,
                author=request.user,
                status=incident.status,
                message="Incident acknowledged.",
            )
        return Response(IncidentSerializer(incident).data)

    @action(detail=True, methods=["post"])
    def updates(self, request, pk=None):
        incident = self.get_object()
        serializer = IncidentUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        update = IncidentUpdate.objects.create(
            incident=incident,
            author=request.user,
            status=serializer.validated_data["status"],
            message=serializer.validated_data["message"],
        )

        incident.status = update.status
        if update.status == Incident.Status.RESOLVED and not incident.resolved_at:
            incident.resolved_at = timezone.now()
            incident.save(update_fields=["status", "resolved_at"])
        else:
            incident.save(update_fields=["status"])

        return Response(IncidentSerializer(incident).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        incident = self.get_object()
        incident.status = Incident.Status.RESOLVED
        if not incident.resolved_at:
            incident.resolved_at = timezone.now()
        incident.save(update_fields=["status", "resolved_at"])
        IncidentUpdate.objects.create(
            incident=incident,
            author=request.user,
            status=Incident.Status.RESOLVED,
            message="Incident marked as resolved.",
        )
        return Response(IncidentSerializer(incident).data)