from datetime import date
from django.core.exceptions import ValidationError
from django.test import TestCase
from users.models import User
from vehicles.models import Category, Vehicle
from .models import Booking


class BookingOverlapTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email="owner@easyrent.test",
            password="securepassword123",
            full_name="Owner One",
            role=User.ROLE_OWNER,
        )
        self.client_a = User.objects.create_user(
            email="clienta@easyrent.test",
            password="securepassword123",
            full_name="Client A",
            role=User.ROLE_CLIENT,
        )
        self.client_b = User.objects.create_user(
            email="clientb@easyrent.test",
            password="securepassword123",
            full_name="Client B",
            role=User.ROLE_CLIENT,
        )
        category = Category.objects.create(name="Electric", slug="electric")
        self.vehicle = Vehicle.objects.create(
            owner=self.owner,
            category=category,
            title="Tesla Model S Plaid",
            make="Tesla",
            model_name="Model S",
            year=2025,
            daily_rate=165.00,
            location="Austin, TX",
        )

    def test_prevents_overlapping_booking_dates(self):
        Booking.objects.create(
            vehicle=self.vehicle,
            client=self.client_a,
            start_date=date(2026, 12, 15),
            end_date=date(2026, 12, 18),
        )
        with self.assertRaises(ValidationError):
            Booking.objects.create(
                vehicle=self.vehicle,
                client=self.client_b,
                start_date=date(2026, 12, 17),
                end_date=date(2026, 12, 20),
            )

    def test_allows_non_overlapping_adjacent_dates(self):
        Booking.objects.create(
            vehicle=self.vehicle,
            client=self.client_a,
            start_date=date(2026, 12, 15),
            end_date=date(2026, 12, 18),
        )
        second = Booking.objects.create(
            vehicle=self.vehicle,
            client=self.client_b,
            start_date=date(2026, 12, 19),
            end_date=date(2026, 12, 21),
        )
        self.assertEqual(second.total_price, 495)
