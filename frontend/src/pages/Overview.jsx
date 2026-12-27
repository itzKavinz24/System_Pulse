
import { useState, useEffect, useRef } from "react";

import {
    Server,
    CheckCircle,
    XCircle,
    AlertTriangle
} from "lucide-react";

import StatCard from "../components/StatCard";

import { getServices } from "../services/serviceApi";
import { getLatestServiceChecks } from "../services/monitoringApi";
import { getIncidents } from "../services/incidentApi";

function Overview() {

    const [services, setServices] = useState([]);
    const [monitoring, setMonitoring] = useState([]);
    const [incidents, setIncidents] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Prevent overlapping API requests
    const isFetching = useRef(false);

    useEffect(() => {

        let isMounted = true;

        const fetchDashboardData = async () => {

            if (isFetching.current) return;

            isFetching.current = true;

            try {

                const [
                    serviceData,
                    monitoringData,
                    incidentData
                ] = await Promise.all([
                    getServices(),
                    getLatestServiceChecks(),
                    getIncidents()
                ]);

                if (!isMounted) return;

                setServices(serviceData);
                setMonitoring(monitoringData);
                setIncidents(incidentData);

                setError("");

            } catch (err) {

                console.error(
                    "Dashboard data fetching failed:",
                    err
                );

                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to refresh dashboard data."
                    );
                }

            } finally {

                isFetching.current = false;

                if (isMounted) {
                    setLoading(false);
                }

            }

        };

        // Initial API call
        fetchDashboardData();

        // Automatically refresh every 10 seconds
        const intervalId = setInterval(() => {
            fetchDashboardData();
        }, 10000);

        // Cleanup when component unmounts
        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };

    }, []);

    // Calculate dashboard statistics

    const activeServices = monitoring.filter(
        service => service.is_active
    );

    const totalServices = services.length;

    const servicesUp = activeServices.filter(
        service => service.status === "UP"
    ).length;

    const servicesDown = activeServices.filter(
        service => service.status === "DOWN"
    ).length;

    const activeIncidents = incidents.filter(
        incident =>
            incident.status === "OPEN" ||
            incident.status === "ACKNOWLEDGED"
    ).length;

    return (

        <div className="space-y-8">

            {/* Page heading */}

            <div>

                <h2 className="text-2xl font-bold text-white">
                    System Overview
                </h2>

                <p className="text-sm text-slate-400 mt-1">
                    Monitor the health of your distributed services.
                </p>

            </div>

            {/* Statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                <StatCard
                    title="Total Services"
                    value={loading ? "..." : totalServices}
                    description="Registered services"
                    icon={Server}
                    color="text-blue-400"
                />

                <StatCard
                    title="Services UP"
                    value={loading ? "..." : servicesUp}
                    description="Currently healthy"
                    icon={CheckCircle}
                    color="text-green-400"
                />

                <StatCard
                    title="Services DOWN"
                    value={loading ? "..." : servicesDown}
                    description="Currently unhealthy"
                    icon={XCircle}
                    color="text-red-400"
                />

                <StatCard
                    title="Active Incidents"
                    value={loading ? "..." : activeIncidents}
                    description="Open and acknowledged"
                    icon={AlertTriangle}
                    color="text-yellow-400"
                />

            </div>

            {/* Registered Services */}

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

                <h3 className="text-lg font-semibold text-white">
                    Registered Services
                </h3>

                <p className="text-sm text-slate-400 mt-1">
                    Services registered with SystemPulse.
                </p>

                {/* Loading state */}

                {loading && (
                    <p className="text-slate-400 py-8">
                        Loading dashboard data...
                    </p>
                )}

                {/* Error state */}

                {error && (
                    <p className="text-red-400 py-4">
                        {error}
                    </p>
                )}

                {/* Empty state */}

                {!loading && !error && services.length === 0 && (
                    <p className="text-slate-400 py-8">
                        No services registered yet.
                    </p>
                )}

                {/* Services list */}

                {!loading && services.length > 0 && (

                    <div className="mt-6 space-y-3">

                        {services.map(service => {

                            const latestCheck = monitoring.find(
                                check => check.service_id === service.id
                            );

                            return (

                                <div
                                    key={service.id}
                                    className="flex items-center justify-between border border-slate-800 rounded-lg p-4"
                                >

                                    <div>

                                        <p className="text-white font-medium">
                                            {service.name}
                                        </p>

                                        <p className="text-xs text-slate-500 mt-1">
                                            {service.health_url}
                                        </p>

                                    </div>

                                    <div className="text-right">

                                        <span
                                            className={`text-xs font-medium ${
                                                !service.is_active
                                                    ? "text-slate-400"
                                                    : latestCheck?.status === "UP"
                                                        ? "text-green-400"
                                                        : latestCheck?.status === "DOWN"
                                                            ? "text-red-400"
                                                            : "text-yellow-400"
                                            }`}
                                        >
                                            {!service.is_active
                                                ? "Inactive"
                                                : latestCheck?.status || "Unknown"}
                                        </span>

                                        {latestCheck?.response_time_ms !== null &&
                                            latestCheck?.response_time_ms !== undefined && (

                                                <p className="text-xs text-slate-500 mt-1">
                                                    {latestCheck.response_time_ms} ms
                                                </p>

                                            )}

                                    </div>

                                </div>

                            );

                        })}

                    </div>

                )}

            </div>

        </div>

    );

}

export default Overview;
