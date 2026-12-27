
import { useState, useEffect, useCallback, useRef } from "react";

import {
    Activity,
    Clock,
    TrendingUp,
    TrendingDown,
    RefreshCw,
    CheckCircle,
    XCircle
} from "lucide-react";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

import StatCard from "../components/StatCard";

import { getServices } from "../services/serviceApi";
import { getServiceCheckHistory } from "../services/performanceApi";
import { getServiceAvailability } from "../services/availabilityApi";

function Performance() {

    const [services, setServices] = useState([]);
    const [selectedServiceId, setSelectedServiceId] = useState("");
    const [selectedHours, setSelectedHours] = useState(24);

    const [history, setHistory] = useState([]);
    const [availability, setAvailability] = useState(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [availabilityError, setAvailabilityError] = useState("");

    const requestId = useRef(0);

    // Fetch registered services
    useEffect(() => {

        let isMounted = true;

        const fetchServices = async () => {

            try {

                const data = await getServices();

                if (!isMounted) return;

                setServices(data);

                if (data.length > 0) {
                    setSelectedServiceId(data[0].id);
                } else {
                    setLoading(false);
                }

            } catch (err) {

                console.error("Service fetching failed:", err);

                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load services."
                    );

                    setLoading(false);
                }

            }

        };

        fetchServices();

        return () => {
            isMounted = false;
        };

    }, []);

    // Fetch history and availability analytics
    const fetchAnalytics = useCallback(async () => {

        if (!selectedServiceId) return;

        const currentRequest = ++requestId.current;

        setRefreshing(true);
        setError("");
        setAvailabilityError("");

        try {

            const [historyResult, availabilityResult] =
                await Promise.allSettled([

                    getServiceCheckHistory(selectedServiceId),

                    getServiceAvailability(
                        selectedServiceId,
                        selectedHours
                    )

                ]);

            // Ignore outdated responses
            if (currentRequest !== requestId.current) return;

            if (historyResult.status === "fulfilled") {

                setHistory(historyResult.value || []);

            } else {

                setError(
                    historyResult.reason?.response?.data?.message ||
                    "Unable to load health check history."
                );

            }

            if (availabilityResult.status === "fulfilled") {

                setAvailability(availabilityResult.value);

            } else {

                setAvailability(null);

                setAvailabilityError(
                    availabilityResult.reason?.response?.data?.message ||
                    "Unable to load availability analytics."
                );

            }

        } finally {

            if (currentRequest === requestId.current) {
                setLoading(false);
                setRefreshing(false);
            }

        }

    }, [selectedServiceId, selectedHours]);

    // Initial fetch and automatic refresh every 10 seconds
    useEffect(() => {

        if (!selectedServiceId) return;

        setLoading(true);

        fetchAnalytics();

        const interval = setInterval(fetchAnalytics, 10000);

        return () => {
            clearInterval(interval);
        };

    }, [selectedServiceId, selectedHours, fetchAnalytics]);

    // Calculate response-time statistics from history
    const responseTimes = history
        .map((check) => Number(check.response_time_ms))
        .filter((time) => Number.isFinite(time));

    const averageResponseTime =
        responseTimes.length > 0
            ? (
                responseTimes.reduce((sum, time) => sum + time, 0) /
                responseTimes.length
            ).toFixed(2)
            : "—";

    const minimumResponseTime =
        responseTimes.length > 0
            ? Math.min(...responseTimes)
            : "—";

    const maximumResponseTime =
        responseTimes.length > 0
            ? Math.max(...responseTimes)
            : "—";

    // Prepare chart data
    const chartData = history.map((check) => ({
        time: new Date(check.checked_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        }),
        responseTime: check.response_time_ms
    }));

    const recentChecks = [...history].reverse().slice(0, 10);

    const uptime = availability?.uptime_percentage;
    const downtime = availability?.downtime_percentage;

    const hasAvailabilityData =
        availability && availability.total_checks > 0;

    return (

        <div className="space-y-6">

            {/* Page heading */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>

                    <h1 className="text-2xl font-bold text-white">
                        Performance Analytics
                    </h1>

                    <p className="mt-1 text-sm text-gray-400">
                        Monitor service response times and availability.
                    </p>

                </div>

                <button
                    onClick={fetchAnalytics}
                    disabled={!selectedServiceId || refreshing}
                    className="flex items-center justify-center gap-2 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-800 disabled:opacity-50"
                >

                    <RefreshCw
                        size={16}
                        className={refreshing ? "animate-spin" : ""}
                    />

                    Refresh

                </button>

            </div>

            {/* Service and period selection */}
            <div className="flex flex-col gap-4 sm:flex-row">

                <div className="flex-1">

                    <label className="mb-2 block text-sm text-gray-400">
                        Select Service
                    </label>

                    <select
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-white outline-none"
                    >

                        {services.map((service) => (

                            <option key={service.id} value={service.id}>
                                {service.name}
                            </option>

                        ))}

                    </select>

                </div>

                <div className="flex-1">

                    <label className="mb-2 block text-sm text-gray-400">
                        Availability Period
                    </label>

                    <select
                        value={selectedHours}
                        onChange={(e) => setSelectedHours(Number(e.target.value))}
                        className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-white outline-none"
                    >

                        <option value={24}>Last 24 hours</option>
                        <option value={168}>Last 7 days</option>
                        <option value={720}>Last 30 days</option>

                    </select>

                </div>

            </div>

            {/* Error messages */}
            {error && (

                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                    {error}
                </div>

            )}

            {availabilityError && (

                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm text-yellow-400">
                    Availability: {availabilityError}
                </div>

            )}

            {/* No services */}
            {!selectedServiceId && !loading && (

                <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">
                    No services available. Add a service to view analytics.
                </div>

            )}

            {selectedServiceId && (

                <>

                    {/* Response time statistics */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        <StatCard
                            title="Average Response Time"
                            value={
                                averageResponseTime === "—"
                                    ? "—"
                                    : `${averageResponseTime} ms`
                            }
                            description="Based on recorded checks"
                            icon={Clock}
                            color="blue"
                        />

                        <StatCard
                            title="Minimum Response Time"
                            value={
                                minimumResponseTime === "—"
                                    ? "—"
                                    : `${minimumResponseTime} ms`
                            }
                            description="Fastest recorded response"
                            icon={TrendingDown}
                            color="green"
                        />

                        <StatCard
                            title="Maximum Response Time"
                            value={
                                maximumResponseTime === "—"
                                    ? "—"
                                    : `${maximumResponseTime} ms`
                            }
                            description="Slowest recorded response"
                            icon={TrendingUp}
                            color="red"
                        />

                        <StatCard
                            title="Total Checks"
                            value={availability?.total_checks ?? "—"}
                            description={`Last ${selectedHours} hours`}
                            icon={Activity}
                            color="purple"
                        />

                    </div>

                    {/* Availability analytics */}
                    <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">

                        <div className="mb-5">

                            <h2 className="text-lg font-semibold text-white">
                                Service Availability
                            </h2>

                            <p className="mt-1 text-sm text-gray-400">
                                Based on health checks during the selected period.
                            </p>

                        </div>

                        {loading ? (

                            <p className="text-sm text-gray-400">
                                Loading availability...
                            </p>

                        ) : !hasAvailabilityData ? (

                            <p className="text-sm text-gray-400">
                                No health check data available for this period.
                            </p>

                        ) : (

                            <>

                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

                                    {/* Uptime */}
                                    <div>

                                        <div className="mb-2 flex items-center justify-between">

                                            <span className="flex items-center gap-2 text-sm text-gray-300">

                                                <CheckCircle
                                                    size={16}
                                                    className="text-green-400"
                                                />

                                                Uptime

                                            </span>

                                            <span className="text-xl font-bold text-green-400">
                                                {Number(uptime).toFixed(2)}%
                                            </span>

                                        </div>

                                        <div className="h-3 overflow-hidden rounded-full bg-gray-700">

                                            <div
                                                className="h-full rounded-full bg-green-500"
                                                style={{
                                                    width: `${Math.max(
                                                        0,
                                                        Math.min(100, Number(uptime))
                                                    )}%`
                                                }}
                                            />

                                        </div>

                                    </div>

                                    {/* Downtime */}
                                    <div>

                                        <div className="mb-2 flex items-center justify-between">

                                            <span className="flex items-center gap-2 text-sm text-gray-300">

                                                <XCircle
                                                    size={16}
                                                    className="text-red-400"
                                                />

                                                Downtime

                                            </span>

                                            <span className="text-xl font-bold text-red-400">
                                                {Number(downtime).toFixed(2)}%
                                            </span>

                                        </div>

                                        <div className="h-3 overflow-hidden rounded-full bg-gray-700">

                                            <div
                                                className="h-full rounded-full bg-red-500"
                                                style={{
                                                    width: `${Math.max(
                                                        0,
                                                        Math.min(100, Number(downtime))
                                                    )}%`
                                                }}
                                            />

                                        </div>

                                    </div>

                                </div>

                                {/* Check counts */}
                                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-gray-800 pt-5 text-center">

                                    <div>

                                        <p className="text-2xl font-bold text-white">
                                            {availability.total_checks}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-400">
                                            Total Checks
                                        </p>

                                    </div>

                                    <div>

                                        <p className="text-2xl font-bold text-green-400">
                                            {availability.successful_checks}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-400">
                                            Successful
                                        </p>

                                    </div>

                                    <div>

                                        <p className="text-2xl font-bold text-red-400">
                                            {availability.failed_checks}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-400">
                                            Failed
                                        </p>

                                    </div>

                                </div>

                            </>

                        )}

                    </div>

                    {/* Response time chart */}
                    <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">

                        <h2 className="mb-5 text-lg font-semibold text-white">
                            Response Time History
                        </h2>

                        {loading ? (

                            <p className="text-sm text-gray-400">
                                Loading chart...
                            </p>

                        ) : chartData.length === 0 ? (

                            <p className="py-10 text-center text-sm text-gray-400">
                                No response-time data available.
                            </p>

                        ) : (

                            <div className="h-72 w-full">

                                <ResponsiveContainer width="100%" height="100%">

                                    <LineChart data={chartData}>

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#374151"
                                        />

                                        <XAxis
                                            dataKey="time"
                                            stroke="#9CA3AF"
                                            tick={{ fontSize: 12 }}
                                        />

                                        <YAxis
                                            stroke="#9CA3AF"
                                            tick={{ fontSize: 12 }}
                                            label={{
                                                value: "Response Time (ms)",
                                                angle: -90,
                                                position: "insideLeft",
                                                fill: "#9CA3AF"
                                            }}
                                        />

                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: "#111827",
                                                border: "1px solid #374151",
                                                borderRadius: "8px",
                                                color: "#fff"
                                            }}
                                            formatter={(value) => [
                                                `${value} ms`,
                                                "Response Time"
                                            ]}
                                        />

                                        <Line
                                            type="monotone"
                                            dataKey="responseTime"
                                            stroke="#60A5FA"
                                            strokeWidth={2}
                                            dot={false}
                                            connectNulls={false}
                                        />

                                    </LineChart>

                                </ResponsiveContainer>

                            </div>

                        )}

                    </div>

                    {/* Recent health checks */}
                    <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">

                        <div className="border-b border-gray-800 p-5">

                            <h2 className="text-lg font-semibold text-white">
                                Recent Health Checks
                            </h2>

                        </div>

                        {loading ? (

                            <p className="p-5 text-sm text-gray-400">
                                Loading health checks...
                            </p>

                        ) : recentChecks.length === 0 ? (

                            <p className="p-5 text-sm text-gray-400">
                                No health checks recorded yet.
                            </p>

                        ) : (

                            <div className="overflow-x-auto">

                                <table className="w-full text-left text-sm">

                                    <thead className="bg-gray-800/50 text-gray-400">

                                        <tr>
                                            <th className="px-5 py-3">Status</th>
                                            <th className="px-5 py-3">Response Time</th>
                                            <th className="px-5 py-3">Status Code</th>
                                            <th className="px-5 py-3">Checked At</th>
                                        </tr>

                                    </thead>

                                    <tbody>

                                        {recentChecks.map((check) => (

                                            <tr
                                                key={check.id}
                                                className="border-t border-gray-800"
                                            >

                                                <td className="px-5 py-3">

                                                    <span
                                                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                            check.status === "UP"
                                                                ? "bg-green-500/10 text-green-400"
                                                                : "bg-red-500/10 text-red-400"
                                                        }`}
                                                    >
                                                        {check.status}
                                                    </span>

                                                </td>

                                                <td className="px-5 py-3 text-gray-300">
                                                    {check.response_time_ms ?? "—"} ms
                                                </td>

                                                <td className="px-5 py-3 text-gray-300">
                                                    {check.status_code ?? "—"}
                                                </td>

                                                <td className="px-5 py-3 text-gray-400">
                                                    {new Date(check.checked_at).toLocaleString()}
                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </div>

                </>

            )}

        </div>

    );

}

export default Performance;
