from rest_framework import permissions, viewsets
from core.permissions import IsCarOwner, IsVehicleOwnerOrReadOnly
from .models import Category, Vehicle
from .serializers import CategorySerializer, VehicleSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """List and retrieve vehicle categories."""

    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = (permissions.AllowAny,)
    lookup_field = "slug"


class VehicleViewSet(viewsets.ModelViewSet):
    """Browse vehicles by category (public) and manage listings (car owners)."""

    queryset = Vehicle.objects.select_related("owner", "category").prefetch_related("bookings")
    serializer_class = VehicleSerializer
    filterset_fields = ("category__slug", "transmission", "fuel_type", "is_available")
    search_fields = ("title", "make", "model_name", "location", "description")
    ordering_fields = ("daily_rate", "year", "created_at")

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        if self.action == "create":
            return [permissions.IsAuthenticated(), IsCarOwner()]
        return [permissions.IsAuthenticated(), IsCarOwner(), IsVehicleOwnerOrReadOnly()]

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
