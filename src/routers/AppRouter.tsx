import { MainLayout } from '../Layouts/MainLayout';
import { useNavigation } from '../hooks/useBookings';
import { AuthPage } from '../pages/AuthPage';
import { BrowseVehiclesPage } from '../pages/BrowseVehiclesPage';
import { ClientBookingsPage } from '../pages/ClientBookingsPage';
import { HomePage } from '../pages/HomePage';
import { OwnerDashboardPage } from '../pages/OwnerDashboardPage';
import { VehicleDetailPage } from '../pages/VehicleDetailPage';

export function AppRouter() {
  const { route } = useNavigation();

  let content = <HomePage />;
  switch (route.page) {
    case 'home':
      content = <HomePage />;
      break;
    case 'fleet':
      content = <BrowseVehiclesPage initialCategory={route.category || 'all'} />;
      break;
    case 'vehicle':
      content = <VehicleDetailPage vehicleId={route.vehicleId} />;
      break;
    case 'auth':
      content = (
        <AuthPage
          initialMode={route.mode || 'login'}
          presetRole={route.presetRole || 'client'}
        />
      );
      break;
    case 'owner':
      content = <OwnerDashboardPage />;
      break;
    case 'bookings':
      content = <ClientBookingsPage />;
      break;
  }

  return <MainLayout>{content}</MainLayout>;
}
