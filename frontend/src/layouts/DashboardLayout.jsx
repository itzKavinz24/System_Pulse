
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { Outlet } from "react-router-dom";

function DashboardLayout() {
  return (
    <div className="flex min-h-screen bg-slate-900">

      {/* Persistent sidebar */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">

        <Header />

        {/* Individual page renders here */}
        <main className="flex-1 p-8 text-white">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default DashboardLayout;
