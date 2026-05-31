import { Navigate, Route, Routes } from "react-router-dom";
import { isAuthenticated } from "./auth.js";
import AppLayout from "./layout/AppLayout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Cargo from "./pages/Cargo.jsx";
import Drivers from "./pages/Drivers.jsx";
import Offers from "./pages/Offers.jsx";
import Tracking from "./pages/Tracking.jsx";
import Login from "./pages/Login.jsx";

function ProtectedRoute({ children }) {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="cargo" element={<Cargo />} />
        <Route path="drivers" element={<Drivers />} />
        <Route path="offers" element={<Offers />} />
        <Route path="tracking" element={<Tracking />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
