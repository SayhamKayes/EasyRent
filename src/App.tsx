import './App.css';
import { AuthProvider } from './Context/AuthContext';
import { RentalProvider } from './Context/RentalContext';
import { AppRouter } from './routers/AppRouter';

export default function App() {
  return (
    <AuthProvider>
      <RentalProvider>
        <AppRouter />
      </RentalProvider>
    </AuthProvider>
  );
}
