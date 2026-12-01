from django.conf import settings
from django.db import models
from core.models import TimeStampedModel


class Category(TimeStampedModel):
    """Vehicle categories such as Sedan, SUV, Electric, Sports, Luxury, Van."""

    name = models.CharField(max_length=64, unique=True)
    slug = models.SlugField(max_length=64, unique=True)
    description = models.TextField(blank=True, default="")

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Vehicle(TimeStampedModel):
    """A rentable vehicle listed by a Car Owner under a specific Category."""

    TRANSMISSION_CHOICES = (
        ("Automatic", "Automatic"),
        ("Manual", "Manual"),
    )
    FUEL_CHOICES = (
        ("Electric", "Electric"),
        ("Hybrid", "Hybrid"),
        ("Petrol", "Petrol"),
        ("Diesel", "Diesel"),
    )

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="vehicles",
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="vehicles",
    )
    title = models.CharField(max_length=140)
    make = models.CharField(max_length=64)
    model_name = models.CharField(max_length=64)
    year = models.PositiveSmallIntegerField()
    daily_rate = models.DecimalField(max_digits=8, decimal_places=2)
    location = models.CharField(max_length=120)
    seats = models.PositiveSmallIntegerField(default=5)
    transmission = models.CharField(
        max_length=16, choices=TRANSMISSION_CHOICES, default="Automatic"
    )
    fuel_type = models.CharField(
        max_length=16, choices=FUEL_CHOICES, default="Petrol"
    )
    description = models.TextField(blank=True, default="")
    image_url = models.CharField(max_length=500, blank=True, default="")
    is_available = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.year} {self.title} ({self.category.name})"
