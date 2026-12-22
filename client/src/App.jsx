import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { Complaints } from './pages/Complaints.jsx';
import { CustomerDetail } from './pages/CustomerDetail.jsx';
import { Customers } from './pages/Customers.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Login } from './pages/Login.jsx';
import { Payments } from './pages/Payments.jsx';
import { Plans } from './pages/Plans.jsx';
import { PublicPay } from './pages/PublicPay.jsx';
import { PublicComplaint } from './pages/PublicComplaint.jsx';

export function App() {
  return (
    <Routes>
      {/* For customers: the only pages that open without a login. */}
      <Route path="complaint" element={<PublicComplaint />} />
      <Route path="pay/:token" element={<PublicPay />} />
      <Route path="*" element={<AdminApp />} />
    </Routes>
  );
}

function AdminApp() {
  const { loggedIn } = useAuth();
  if (!loggedIn) return <Login />; // The address stays, so login returns to the same page.

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="payments" element={<Payments />} />
        <Route path="complaints" element={<Complaints />} />
        <Route path="plans" element={<Plans />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
