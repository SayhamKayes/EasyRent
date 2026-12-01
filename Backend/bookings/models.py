from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from core.models import TimeStampedModel
from vehicles.models import Vehicle


class Booking(TimeStampedModel):
    """Vehicle reservation with strict inclusive date-overlap protection."""

    STATUS_PENDING = "pending"
    STATUS_CONFIRMED = "confirmed"
    STATUS_CANCELLED = "cancelled"
    STATUS_CHOICES = (
        (STATUS_PENDING, "Pending"),
        (STATUS_CONFIRMED, "Confirmed"),
        (STATUS_CANCELLED, "Cancelled"),
    )

    vehicle = models.ForeignKey(
        Vehicle,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    start_date = models.DateField()
    end_date = models.DateField()
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=16, choices=STATUS_CHOICES, default=STATUS_CONFIRMED
    )
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["vehicle", "start_date", "end_date"]),
        ]

    def clean(self):
        if self.end_date < self.start_date:
            raise ValidationError("End date must be on or after the start date.")

        if self.status != self.STATUS_CANCELLED:
            # Inclusive overlap check: start_a <= end_b AND start_b <= end_a
            overlapping = Booking.objects.filter(
                vehicle=self.vehicle,
                start_date__lte=self.end_date,
                end_date__gte=self.start_date,
            ).exclude(status=self.STATUS_CANCELLED)
            if self.pk:
                overlapping = overlapping.exclude(pk=self.pk)
            if overlapping.exists():
                conflict = overlapping.first()
                raise ValidationError(
                    f"This vehicle is already booked from {conflict.start_date} to {conflict.end_date}."
                )

    def save(self, *args, **kwargs):
        days = (self.end_date - self.start_date).days + 1
        self.total_price = self.vehicle.daily_rate * days
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Booking #{self.pk}: {self.vehicle.title} ({self.start_date} to {self.end_date})"
