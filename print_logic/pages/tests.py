from django.test import TestCase
from django.urls import reverse


class HomePageTests(TestCase):
    def setUp(self):
        self.response = self.client.get(reverse("home"))

    def test_shows_contact_details(self):
        self.assertContains(self.response, "tel:+17865835335")
        self.assertContains(self.response, "mailto:schehin@dscglobalsolutions.com")

    def test_makes_no_fujifilm_claim(self):
        # The dealership is pending, so the site must not mention it yet.
        self.assertNotContains(self.response, "fuji")
        self.assertNotContains(self.response, "FUJI")
        self.assertNotContains(self.response, "Fuji")
