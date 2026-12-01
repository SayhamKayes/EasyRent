from django.test import TestCase
from users.models import User
from .models import Category, Vehicle


class VehicleCategoryTests(TestCase):
    def test_vehicles_filter_by_category(self):
        owner = User.objects.create_user(
            email="fleet@easyrent.test",
            password="securepassword123",
            full_name="Fleet Owner",
            role=User.ROLE_OWNER,
        )
        suv = Category.objects.create(name="SUV", slug="suv")
        sedan = Category.objects.create(name="Sedan", slug="sedan")
        Vehicle.objects.create(
            owner=owner,
            category=suv,
            title="Audi e-tron Sportback",
            make="Audi",
            model_name="e-tron",
            year=2025,
            daily_rate=145.00,
            location="San Francisco, CA",
        )
        Vehicle.objects.create(
            owner=owner,
            category=sedan,
            title="BMW 540i Executive",
            make="BMW",
            model_name="540i",
            year=2025,
            daily_rate=128.00,
            location="San Francisco, CA",
        )
        self.assertEqual(Vehicle.objects.filter(category__slug="suv").count(), 1)
        self.assertEqual(Vehicle.objects.filter(category__slug="sedan").count(), 1)
