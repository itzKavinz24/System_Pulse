
import { useState, useEffect, useCallback } from "react";

import {
    AlertTriangle,
    RefreshCw,
    CheckCircle,
    Clock,
    ShieldCheck
} from "lucide-react";

import {
    getIncidents,
    acknowledgeIncident,
    resolveIncident
} from "../services/incidentApi";

import socket from "../services/socket";

// Format timestamps
function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleString();
}

// Get status badge styling
function getStatusStyle(status) {
    switch (status) {
        case "OPEN":
            return "bg-red-500/10 text-red-400 border-red-500/30";

        case "ACKNOWLEDGED":
            return "bg-yellow-500/10 text-yellow-400 border-yellow-500/30";

        case "RESOLVED":
            return "bg-green-500/10 text-green-400 border-green-500/30";

        default:
            return "bg-slate-500/10 text-slate-400 border-slate-500/30";
    }
}

function Incidents() {

    // Incident data
    const [incidents, setIncidents] = useState([]);

    // Loading and error states
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // Track the incident currently being updated
    const [actionLoading, setActionLoading] = useState(null);

    // Fetch incidents
    const fetchIncidents = useCallback(async (showLoader = false) => {

        try {

            if (showLoader) {
                setLoading(true);
            }

            setError("");

            const data = await getIncidents();

            setIncidents(data);

        } catch (err) {

            console.error("Incident fetching failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load incidents."
            );

        } finally {

            if (showLoader) {
                setLoading(false);
            }

        }

    }, []);

    // Initial incident fetch
    useEffect(() => {

        fetchIncidents(true);

    }, [fetchIncidents]);

    // Listen for real-time incident events
    useEffect(() => {

        // Handle newly created incident
        const handleIncidentCreated = (data) => {

            console.log("New incident received:", data);

            const newIncident = {
                ...data.incident,
                service_name:
                    data.service_name ||
                    data.incident.service_name
            };

            setIncidents((prevIncidents) => {

                // Prevent duplicate incidents
                const alreadyExists = prevIncidents.some(
                    incident => incident.id === newIncident.id
                );

                if (alreadyExists) {
                    return prevIncidents.map(incident =>
                        incident.id === newIncident.id
                            ? { ...incident, ...newIncident }
                            : incident
                    );
                }

                return [
                    newIncident,
                    ...prevIncidents
                ];

            });

        };

        // Handle resolved incident
        const handleIncidentResolved = (data) => {

            console.log("Incident resolved:", data);

            setIncidents((prevIncidents) => {

                return prevIncidents.map((incident) =>

                    incident.id === data.incident.id
                        ? {
                            ...incident,
                            ...data.incident,
                            service_name:
                                data.service_name ||
                                incident.service_name,
                            status: "RESOLVED"
                        }
                        : incident

                );

            });

        };

        // Register Socket.IO listeners
        socket.on(
            "incident_created",
            handleIncidentCreated
        );

        socket.on(
            "incident_resolved",
            handleIncidentResolved
        );

        // Remove listeners on component unmount
        return () => {

            socket.off(
                "incident_created",
                handleIncidentCreated
            );

            socket.off(
                "incident_resolved",
                handleIncidentResolved
            );

        };

    }, []);

    // Acknowledge an incident
    const handleAcknowledge = async (incident) => {

        try {

            setActionLoading({
                id: incident.id,
                action: "acknowledge"
            });

            setError("");
            setSuccessMessage("");

            await acknowledgeIncident(incident.id);

            setSuccessMessage(
                `Incident for ${
                    incident.service_name ||
                    incident.service?.name ||
                    incident.service_id
                } acknowledged successfully.`
            );

            // Fetch updated incident after manual action
            await fetchIncidents();

        } catch (err) {

            console.error("Incident acknowledgement failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to acknowledge incident."
            );

        } finally {

            setActionLoading(null);

        }

    };

    // Resolve an incident manually
    const handleResolve = async (incident) => {

        try {

            setActionLoading({
                id: incident.id,
                action: "resolve"
            });

            setError("");
            setSuccessMessage("");

            await resolveIncident(incident.id);

            setSuccessMessage(
                `Incident for ${
                    incident.service_name ||
                    incident.service?.name ||
                    incident.service_id
                } resolved successfully.`
            );

            // Fetch updated incident after manual action
            await fetchIncidents();

        } catch (err) {

            console.error("Incident resolution failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to resolve incident."
            );

        } finally {

            setActionLoading(null);

        }

    };

    // Calculate incident statistics
    const openIncidents = incidents.filter(
        incident => incident.status === "OPEN"
    ).length;

    const acknowledgedIncidents = incidents.filter(
        incident => incident.status === "ACKNOWLEDGED"
    ).length;

    const resolvedIncidents = incidents.filter(
        incident => incident.status === "RESOLVED"
    ).length;

    // Reusable statistics card
    const StatCard = ({ title, value, icon: Icon, color }) => (

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">

            <div className="flex items-center justify-between">

                <div>

                    <p className="text-sm text-slate-400">
                        {title}
                    </p>

                    <p className="text-2xl font-bold text-white mt-2">
                        {loading ? "..." : value}
                    </p>

                </div>

                <Icon className={color} size={26} />

            </div>

        </div>

    );

    return (

        <div className="space-y-8">

            {/* Page heading */}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                <div>

                    <h2 className="text-2xl font-bold text-white">
                        Incidents
                    </h2>

                    <p className="mt-2 text-slate-400">
                        Track, acknowledge and resolve service incidents.
                    </p>

                </div>

                <button
                    type="button"
                    onClick={() => fetchIncidents(true)}
                    disabled={loading || actionLoading !== null}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >

                    <RefreshCw size={16} />

                    Refresh

                </button>

            </div>

            {/* Success message */}

            {successMessage && (

                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-green-400">

                    {successMessage}

                </div>

            )}

            {/* Error message */}

            {error && (

                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">

                    {error}

                </div>

            )}

            {/* Incident statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                <StatCard
                    title="Open Incidents"
                    value={openIncidents}
                    icon={AlertTriangle}
                    color="text-red-400"
                />

                <StatCard
                    title="Acknowledged"
                    value={acknowledgedIncidents}
                    icon={Clock}
                    color="text-yellow-400"
                />

                <StatCard
                    title="Resolved"
                    value={resolvedIncidents}
                    icon={CheckCircle}
                    color="text-green-400"
                />

            </div>

            {/* Loading state */}

            {loading && (

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">

                    <RefreshCw
                        className="animate-spin mx-auto text-blue-400 mb-3"
                        size={28}
                    />

                    <p className="text-slate-400">
                        Loading incidents...
                    </p>

                </div>

            )}

            {/* Empty state */}

            {!loading && !error && incidents.length === 0 && (

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">

                    <ShieldCheck
                        className="mx-auto text-green-400 mb-3"
                        size={36}
                    />

                    <p className="text-white font-medium">
                        No incidents found
                    </p>

                    <p className="text-sm text-slate-400 mt-2">
                        Your registered services have no recorded incidents.
                    </p>

                </div>

            )}

            {/* Incident list */}

            {!loading && !error && incidents.length > 0 && (

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

                    <h3 className="text-lg font-semibold text-white mb-5">
                        All Incidents
                    </h3>

                    <div className="space-y-4">

                        {incidents.map(incident => {

                            const serviceName =
                                incident.service_name ||
                                incident.service?.name ||
                                incident.service_id;

                            const isAcknowledging =
                                actionLoading?.id === incident.id &&
                                actionLoading?.action === "acknowledge";

                            const isResolving =
                                actionLoading?.id === incident.id &&
                                actionLoading?.action === "resolve";

                            const isBusy =
                                actionLoading?.id === incident.id;

                            return (

                                <div
                                    key={incident.id}
                                    className="border border-slate-800 rounded-lg p-5 space-y-4"
                                >

                                    {/* Incident header */}

                                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">

                                        <div className="flex items-start gap-3">

                                            <AlertTriangle
                                                className="text-red-400 mt-1 shrink-0"
                                                size={20}
                                            />

                                            <div>

                                                <h4 className="text-white font-semibold">
                                                    {serviceName}
                                                </h4>

                                                <p className="text-xs text-slate-500 mt-1 break-all">
                                                    Incident ID: {incident.id}
                                                </p>

                                            </div>

                                        </div>

                                        <span
                                            className={`w-fit px-3 py-1 rounded-full border text-xs font-semibold ${getStatusStyle(incident.status)}`}
                                        >

                                            {incident.status}

                                        </span>

                                    </div>

                                    {/* Incident details */}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                        <div>

                                            <p className="text-xs text-slate-500">
                                                Failure Count
                                            </p>

                                            <p className="text-sm text-slate-300 mt-1">
                                                {incident.failure_count ?? "—"}
                                            </p>

                                        </div>

                                        <div>

                                            <p className="text-xs text-slate-500">
                                                Started At
                                            </p>

                                            <p className="text-sm text-slate-300 mt-1">
                                                {formatDate(incident.started_at)}
                                            </p>

                                        </div>

                                        {incident.acknowledged_at && (

                                            <div>

                                                <p className="text-xs text-slate-500">
                                                    Acknowledged At
                                                </p>

                                                <p className="text-sm text-slate-300 mt-1">
                                                    {formatDate(incident.acknowledged_at)}
                                                </p>

                                            </div>

                                        )}

                                        {incident.resolved_at && (

                                            <div>

                                                <p className="text-xs text-slate-500">
                                                    Resolved At
                                                </p>

                                                <p className="text-sm text-slate-300 mt-1">
                                                    {formatDate(incident.resolved_at)}
                                                </p>

                                            </div>

                                        )}

                                    </div>

                                    {/* Incident actions */}

                                    {incident.status !== "RESOLVED" && (

                                        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-4">

                                            {incident.status === "OPEN" && (

                                                <button
                                                    type="button"
                                                    onClick={() => handleAcknowledge(incident)}
                                                    disabled={isBusy || actionLoading !== null}
                                                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 disabled:opacity-50"
                                                >

                                                    <Clock size={15} />

                                                    {isAcknowledging
                                                        ? "Acknowledging..."
                                                        : "Acknowledge"}

                                                </button>

                                            )}

                                            <button
                                                type="button"
                                                onClick={() => handleResolve(incident)}
                                                disabled={isBusy || actionLoading !== null}
                                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-500 disabled:opacity-50"
                                            >

                                                <CheckCircle size={15} />

                                                {isResolving
                                                    ? "Resolving..."
                                                    : "Resolve"}

                                            </button>

                                        </div>

                                    )}

                                </div>

                            );

                        })}

                    </div>

                </div>

            )}

        </div>

    );

}

export default Incidents;
