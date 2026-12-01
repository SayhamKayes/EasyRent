from rest_framework import serializers
from .models import Category, Vehicle


class CategorySerializer(serializers.ModelSerializer):
    vehicle_count = serializers.IntegerField(source="vehicles.count", read_only=True)

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "vehicle_count")


class VehicleSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    owner_name = serializers.CharField(source="owner.full_name", read_only=True)
    booked_dates = serializers.SerializerMethodField()

    class Meta:
        model = Vehicle
        fields = (
            "id",
            "owner",
            "owner_name",
            "category",
            "category_name",
            "category_slug",
            "title",
            "make",
            "model_name",
            "year",
            "daily_rate",
            "location",
            "seats",
            "transmission",
            "fuel_type",
            "description",
            "image_url",
            "is_available",
            "booked_dates",
            "created_at",
        )
        read_only_fields = ("id", "owner", "owner_name", "created_at")

    def validate_image_url(self, value: str) -> str:
        trimmed = (value or "").strip()
        if not trimmed:
            return ""
        if trimmed.startswith("/src/assets/"):
            return trimmed
        if trimmed.startswith("https://"):
            return trimmed
        raise serializers.ValidationError(
            "Image URL must be an https:// link or a built-in studio preset."
        )

    def get_booked_dates(self, obj):
        active_bookings = obj.bookings.exclude(status="cancelled").order_by("start_date")
        return [
            {
                "id": booking.id,
                "start_date": booking.start_date.isoformat(),
                "end_date": booking.end_date.isoformat(),
                "status": booking.status,
            }
            for booking in active_bookings
        ]
