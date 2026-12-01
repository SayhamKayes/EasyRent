from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from core.permissions import IsClient
from .models import Booking
from .serializers import BookingSerializer


class BookingViewSet(viewsets.ModelViewSet):
    """Manage vehicle bookings for Clients and incoming reservations for Car Owners."""

    serializer_class = BookingSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        user = self.request.user
        base = Booking.objects.select_related("vehicle", "vehicle__category", "vehicle__owner", "client")
        if user.role == "owner":
            return base.filter(vehicle__owner=user)
        return base.filter(client=user)

    def get_permissions(self):
        if self.action == "create":
            return [permissions.IsAuthenticated(), IsClient()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(client=self.request.user)

    @action(detail=True, methods=["patch"], url_path="status")
    def update_status(self, request, pk=None):
        booking = self.get_object()
        next_status = request.data.get("status")
        if next_status not in (Booking.STATUS_CONFIRMED, Booking.STATUS_CANCELLED):
            return Response(
                {"detail": "Status must be 'confirmed' or 'cancelled'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if request.user.role == "client" and next_status != Booking.STATUS_CANCELLED:
            return Response(
                {"detail": "Clients may only cancel their own bookings."},
                status=status.HTTP_403_FORBIDDEN,
            )
        booking.status = next_status
        booking.save()
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)
