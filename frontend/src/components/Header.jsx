
import { Bell, Search } from "lucide-react";
import { useLocation } from "react-router-dom";

const pageDetails = {
  "/": {
    title: "Dashboard Overview",
    description: "Monitor your application infrastructure",
  },

  "/services": {
    title: "Services",
    description: "Manage and monitor registered services",
  },

  "/incidents": {
    title: "Incidents",
    description: "Track and manage service incidents",
  },

  "/settings": {
    title: "Settings",
    description: "Configure your SystemPulse preferences",
  },
};

function Header() {

  // Get the current URL information
  const location = useLocation();

  // Find the corresponding page information
  const currentPage = pageDetails[location.pathname] || {
    title: "SystemPulse",
    description: "Application monitoring platform",
  };

  return (
    <header className="h-16 bg-slate-950 border-b border-slate-800 px-8 flex items-center justify-between">

      {/* Page information */}
      <div>
        <h1 className="text-lg font-semibold text-white">
          {currentPage.title}
        </h1>

        <p className="text-xs text-slate-400">
          {currentPage.description}
        </p>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-6">

        {/* Monitoring status */}
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>

          <span className="text-sm text-green-400">
            Monitoring Active
          </span>
        </div>

        {/* Search */}
        <button
          type="button"
          className="text-slate-400 hover:text-white"
          aria-label="Search"
        >
          <Search size={19} />
        </button>

        {/* Notifications */}
        <button
          type="button"
          className="relative text-slate-400 hover:text-white"
          aria-label="Notifications"
        >
          <Bell size={19} />

          <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {/* Admin profile */}
        <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-semibold">
          SP
        </div>

      </div>
    </header>
  );
}

export default Header;
