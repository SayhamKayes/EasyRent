from django.db import transaction
from rest_framework import serializers
from vehicles.models import Vehicle
from .models import Booking


class BookingSerializer(serializers.ModelSerializer):
    vehicle_title = serializers.CharField(source="vehicle.title", read_only=True)
    vehicle_category = serializers.CharField(source="vehicle.category.name", read_only=True)
    vehicle_image = serializers.CharField(source="vehicle.image_url", read_only=True)
    client_name = serializers.CharField(source="client.full_name", read_only=True)
    client_email = serializers.EmailField(source="client.email", read_only=True)
    owner_name = serializers.CharField(source="vehicle.owner.full_name", read_only=True)

    class Meta:
        model = Booking
        fields = (
            "id",
            "vehicle",
            "vehicle_title",
            "vehicle_category",
            "vehicle_image",
            "client",
            "client_name",
            "client_email",
            "owner_name",
            "start_date",
            "end_date",
            "total_price",
            "status",
            "notes",
            "created_at",
        )
        read_only_fields = ("id", "client", "total_price", "status", "created_at")

    def validate(self, attrs):
        vehicle = attrs["vehicle"]
        start_date = attrs["start_date"]
        end_date = attrs["end_date"]

        if not vehicle.is_available:
            raise serializers.ValidationError(
                {"vehicle": "This vehicle is currently paused by its owner."}
            )
        if end_date < start_date:
            raise serializers.ValidationError(
                {"end_date": "Return date must be on or after the pickup date."}
            )

        overlapping = Booking.objects.filter(
            vehicle=vehicle,
            start_date__lte=end_date,
            end_date__gte=start_date,
        ).exclude(status=Booking.STATUS_CANCELLED)

        if overlapping.exists():
            conflict = overlapping.first()
            raise serializers.ValidationError(
                {
                    "dates": (
                        f"Selected dates conflict with an existing reservation "
                        f"({conflict.start_date} to {conflict.end_date})."
                    )
                }
            )
        return attrs

    def create(self, validated_data):
        # Row-level lock on the vehicle prevents concurrent double-booking races in PostgreSQL
        with transaction.atomic():
            vehicle = Vehicle.objects.select_for_update().get(pk=validated_data["vehicle"].pk)
            overlapping = Booking.objects.filter(
                vehicle=vehicle,
                start_date__lte=validated_data["end_date"],
                end_date__gte=validated_data["start_date"],
            ).exclude(status=Booking.STATUS_CANCELLED)
            if overlapping.exists():
                conflict = overlapping.first()
                raise serializers.ValidationError(
                    {
                        "dates": (
                            f"Selected dates conflict with an existing reservation "
                            f"({conflict.start_date} to {conflict.end_date})."
                        )
                    }
                )
            return Booking.objects.create(**validated_data)
