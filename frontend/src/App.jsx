
import { Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import Overview from "./pages/Overview";
import Services from "./pages/Services";
import Incidents from "./pages/Incidents";
import Settings from "./pages/Settings";
import Performance from "./pages/Performance";

function App() {
  return (
    <Routes>

      <Route path="/" element={<DashboardLayout />}>

        <Route index element={<Overview />} />

        <Route path="services" element={<Services />} />

        <Route path="incidents" element={<Incidents />} />
        
        <Route path="performance" element={<Performance />} />

        <Route path="settings" element={<Settings />} />

      </Route>

    </Routes>
  );
}

export default App;
