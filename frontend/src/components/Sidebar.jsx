
import {
  Activity,
  LayoutDashboard,
  Server,
  AlertTriangle,
  Settings,
  Cpu,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const navigationItems = [
  {
    name: "Overview",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Services",
    path: "/services",
    icon: Server,
  },
  {
    name: "Incidents",
    path: "/incidents",
    icon: AlertTriangle,
  },
  {
  name: "Agents",
  path: "/agents",
  icon: Cpu,
},
  {
    name: "Performance",
    path: "/performance",
    icon: Activity
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-slate-950 text-slate-300 border-r border-slate-800 flex flex-col">

      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800">

        <div className="bg-blue-600 p-2 rounded-lg">
          <Activity size={20} className="text-white" />
        </div>

        <span className="text-xl font-bold text-white">
          SystemPulse
        </span>

      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6">

        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4 px-3">
          Workspace
        </p>

        <div className="space-y-2">

          {navigationItems.map((item) => {

            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors
                  ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >

                <Icon size={19} />

                {item.name}

              </NavLink>
            );

          })}

        </div>

      </nav>

      {/* Admin profile */}
      <div className="p-4 border-t border-slate-800">

        <div className="flex items-center gap-3 px-2 py-2">

          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
            SP
          </div>

          <div>
            <p className="text-sm font-medium text-white">
              System Admin
            </p>

            <p className="text-xs text-slate-500">
              Administrator
            </p>
          </div>

        </div>

      </div>

    </aside>
  );
}

export default Sidebar;
