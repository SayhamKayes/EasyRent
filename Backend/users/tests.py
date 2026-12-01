from django.test import TestCase
from .models import User


class UserRoleTests(TestCase):
    def test_create_owner_and_client_accounts(self):
        owner = User.objects.create_user(
            email="owner@easyrent.test",
            password="securepassword123",
            full_name="Arjun Owner",
            role=User.ROLE_OWNER,
        )
        client = User.objects.create_user(
            email="client@easyrent.test",
            password="securepassword123",
            full_name="Maya Client",
            role=User.ROLE_CLIENT,
        )
        self.assertEqual(owner.role, User.ROLE_OWNER)
        self.assertEqual(client.role, User.ROLE_CLIENT)
        self.assertTrue(owner.check_password("securepassword123"))
