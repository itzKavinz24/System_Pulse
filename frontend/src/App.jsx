import { Routes, Route, Navigate } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Overview from "./pages/Overview";
import Services from "./pages/Services";
import Incidents from "./pages/Incidents";
import Settings from "./pages/Settings";
import Performance from "./pages/Performance";
import Agents from "./pages/Agents";

function App() {
    return (
        <Routes>

            {/* Public route */}
            <Route path="/login" element={<Login />} />

            {/* Protected dashboard routes */}
            <Route element={<ProtectedRoute />}>

                <Route path="/" element={<DashboardLayout />}>

                    <Route index element={<Overview />} />
                    <Route path="agents" element={<Agents />} />

                    <Route path="services" element={<Services />} />

                    <Route path="incidents" element={<Incidents />} />

                    <Route path="performance" element={<Performance />} />

                    <Route path="settings" element={<Settings />} />

                </Route>

            </Route>

            {/* Unknown routes */}
            <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
    );
}

export default App;