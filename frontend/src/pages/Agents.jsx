
import { useEffect, useState } from "react";

import {
    getAgents,
    getAgentMetrics
} from "../services/agentApi";

import socket from "../services/socket";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

function Agents() {
    const [agents, setAgents] = useState([]);
    const [metrics, setMetrics] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch initial agent information and metric history
    useEffect(() => {
        let isMounted = true;

        const fetchAgentData = async () => {
            try {
                const agentData = await getAgents();

                const metricResults = await Promise.all(
                    agentData.map(async (agent) => {
                        try {
                            const history = await getAgentMetrics(agent.id);

                            return {
                                agentId: agent.id,
                                history: Array.isArray(history) ? history : []
                            };

                        } catch (err) {
                            console.error(
                                `Failed to fetch metrics for ${agent.id}:`,
                                err
                            );

                            return {
                                agentId: agent.id,
                                history: []
                            };
                        }
                    })
                );

                if (!isMounted) return;

                const metricsMap = {};

                metricResults.forEach((result) => {
                    metricsMap[result.agentId] = result.history;
                });

                setAgents(agentData);

                // Merge API history with any live metrics already received.
                // This prevents the initial API response from overwriting
                // newer Socket.IO events.
                setMetrics((previousMetrics) => {
                    const mergedMetrics = { ...metricsMap };

                    Object.entries(previousMetrics).forEach(
                        ([agentId, liveHistory]) => {
                            const apiHistory = mergedMetrics[agentId] || [];

                            const combinedHistory = [
                                ...liveHistory,
                                ...apiHistory
                            ];

                            const uniqueHistory = Array.from(
                                new Map(
                                    combinedHistory.map((item) => [
                                        item.id,
                                        item
                                    ])
                                ).values()
                            );

                            mergedMetrics[agentId] = uniqueHistory
                                .sort(
                                    (a, b) =>
                                        new Date(b.recorded_at).getTime() -
                                        new Date(a.recorded_at).getTime()
                                )
                                .slice(0, 100);
                        }
                    );

                    return mergedMetrics;
                });

                setError("");

            } catch (err) {
                console.error("Failed to fetch agent data:", err);

                if (isMounted) {
                    setError("Unable to refresh agent information.");
                }

            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchAgentData();

        return () => {
            isMounted = false;
        };

    }, []);


    // Listen for real-time agent metric updates
    useEffect(() => {

        const handleAgentMetricsUpdate = (data) => {
            console.log("FRONTEND RECEIVED AGENT METRICS:", data);

            if (!data || !data.agent_id || !data.id) {
                console.error("Invalid agent metrics payload:", data);
                return;
            }

            setMetrics((previousMetrics) => {

                const agentHistory = previousMetrics[data.agent_id] || [];

                // Prevent duplicate metric records
                const alreadyExists = agentHistory.some(
                    (item) => item.id === data.id
                );

                if (alreadyExists) {
                    return previousMetrics;
                }

                // Insert the newest record
                const updatedHistory = [
                    data,
                    ...agentHistory
                ]
                    .sort(
                        (a, b) =>
                            new Date(b.recorded_at).getTime() -
                            new Date(a.recorded_at).getTime()
                    )
                    .slice(0, 100);

                console.log(
                    `Updating metrics for agent ${data.agent_id}`
                );

                return {
                    ...previousMetrics,
                    [data.agent_id]: updatedHistory
                };
            });
        };

        socket.on(
            "agent_metrics_updated",
            handleAgentMetricsUpdate
        );

        return () => {
            socket.off(
                "agent_metrics_updated",
                handleAgentMetricsUpdate
            );
        };

    }, []);


    // Listen for agent connection status changes
    useEffect(() => {

        const handleAgentStatusChange = (data) => {
            console.log("Real-time agent status received:", data);

            setAgents((previousAgents) =>
                previousAgents.map((agent) =>
                    agent.id === data.agent_id
                        ? {
                            ...agent,
                            status: data.status
                        }
                        : agent
                )
            );
        };

        socket.on(
            "agent_status_changed",
            handleAgentStatusChange
        );

        return () => {
            socket.off(
                "agent_status_changed",
                handleAgentStatusChange
            );
        };

    }, []);


    // Agent status counts
    const connectedAgents = agents.filter(
        (agent) => agent.status === "CONNECTED"
    ).length;

    const disconnectedAgents = agents.length - connectedAgents;


    // Convert bytes to MB
    const formatBytes = (bytes) => {
        if (bytes == null) return "N/A";

        return `${(Number(bytes) / (1024 * 1024)).toFixed(2)} MB`;
    };


    if (loading) {
        return (
            <div className="text-slate-400">
                Loading agent information...
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-red-400">
                {error}
            </div>
        );
    }


    return (
        <div className="space-y-8">

            {/* Page heading */}
            <div>
                <h1 className="text-2xl font-bold text-white">
                    Agent Monitoring
                </h1>

                <p className="text-slate-400 mt-1">
                    Monitor application agents and resource utilization.
                </p>
            </div>


            {/* Summary cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                    <p className="text-sm text-slate-400">
                        Total Agents
                    </p>

                    <h2 className="text-3xl font-bold text-white mt-2">
                        {agents.length}
                    </h2>
                </div>

                <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                    <p className="text-sm text-slate-400">
                        Connected Agents
                    </p>

                    <h2 className="text-3xl font-bold text-green-400 mt-2">
                        {connectedAgents}
                    </h2>
                </div>

                <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                    <p className="text-sm text-slate-400">
                        Disconnected Agents
                    </p>

                    <h2 className="text-3xl font-bold text-red-400 mt-2">
                        {disconnectedAgents}
                    </h2>
                </div>

            </div>


            {/* Registered agents table */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">

                <div className="p-5 border-b border-slate-700">
                    <h2 className="text-lg font-semibold text-white">
                        Registered Agents & Resource Usage
                    </h2>
                </div>

                <div className="overflow-x-auto">

                    <table className="w-full text-sm text-left">

                        <thead className="bg-slate-900 text-slate-400">
                            <tr>
                                <th className="px-5 py-4">Service</th>
                                <th className="px-5 py-4">Agent ID</th>
                                <th className="px-5 py-4">Version</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4">CPU Usage</th>
                                <th className="px-5 py-4">Memory RSS</th>
                                <th className="px-5 py-4">Heap Used</th>
                                <th className="px-5 py-4">Last Heartbeat</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-700">

                            {agents.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="text-center py-8 text-slate-400"
                                    >
                                        No agents registered yet.
                                    </td>
                                </tr>
                            ) : (
                                agents.map((agent) => {

                                    const history = metrics[agent.id] || [];
                                    const latest = history[0] || null;

                                    return (
                                        <tr
                                            key={agent.id}
                                            className="hover:bg-slate-700/40"
                                        >

                                            <td className="px-5 py-4 text-white font-medium">
                                                {agent.service_name}
                                            </td>

                                            <td className="px-5 py-4 text-slate-400 font-mono text-xs">
                                                {agent.id}
                                            </td>

                                            <td className="px-5 py-4 text-slate-300 font-mono">
                                                {agent.agent_version || "Unknown"}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                                        agent.status === "CONNECTED"
                                                            ? "bg-green-500/10 text-green-400"
                                                            : "bg-red-500/10 text-red-400"
                                                    }`}
                                                >
                                                    {agent.status}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-white">
                                                {latest
                                                    ? `${Number(latest.cpu_usage_percent).toFixed(2)}%`
                                                    : "N/A"}
                                            </td>

                                            <td className="px-5 py-4 text-white">
                                                {formatBytes(latest?.memory_rss_bytes)}
                                            </td>

                                            <td className="px-5 py-4 text-white">
                                                {formatBytes(latest?.heap_used_bytes)}
                                            </td>

                                            <td className="px-5 py-4 text-slate-400">
                                                {agent.last_heartbeat
                                                    ? new Date(
                                                        agent.last_heartbeat
                                                    ).toLocaleString()
                                                    : "Never"}
                                            </td>

                                        </tr>
                                    );
                                })
                            )}

                        </tbody>

                    </table>

                </div>
            </div>


            {/* Historical resource monitoring */}
            <div className="space-y-6">

                <div>
                    <h2 className="text-xl font-bold text-white">
                        Resource Utilization History
                    </h2>

                    <p className="text-sm text-slate-400 mt-1">
                        Historical CPU and memory usage for registered agents.
                    </p>
                </div>

                {agents.map((agent) => {

                    // API and Socket.IO history are stored newest first.
                    // Reverse the records for chronological chart display.
                    const history = [...(metrics[agent.id] || [])]
                        .reverse()
                        .map((item) => ({
                            time: new Date(
                                item.recorded_at
                            ).toLocaleTimeString(),

                            cpu: Number(item.cpu_usage_percent),

                            memory: Number(item.memory_rss_bytes) /
                                (1024 * 1024)
                        }));

                    return (
                        <div
                            key={agent.id}
                            className="bg-slate-800 border border-slate-700 rounded-xl p-6 space-y-8"
                        >

                            <h3 className="text-lg font-semibold text-white">
                                {agent.service_name}
                            </h3>

                            {history.length === 0 ? (
                                <p className="text-slate-400">
                                    No metric history available yet.
                                </p>
                            ) : (
                                <>

                                    {/* CPU chart */}
                                    <div>
                                        <h4 className="text-sm font-medium text-slate-300 mb-4">
                                            CPU Utilization (%)
                                        </h4>

                                        <ResponsiveContainer
                                            width="100%"
                                            height={250}
                                        >
                                            <LineChart data={history}>

                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    stroke="#334155"
                                                />

                                                <XAxis
                                                    dataKey="time"
                                                    stroke="#94a3b8"
                                                />

                                                <YAxis
                                                    domain={[0, 100]}
                                                    stroke="#94a3b8"
                                                />

                                                <Tooltip
                                                    contentStyle={{
                                                        backgroundColor: "#0f172a",
                                                        border: "1px solid #334155",
                                                        borderRadius: "8px",
                                                        color: "#fff"
                                                    }}
                                                />

                                                <Line
                                                    type="monotone"
                                                    dataKey="cpu"
                                                    name="CPU Usage"
                                                    stroke="#3b82f6"
                                                    strokeWidth={2}
                                                    dot={true}
                                                />

                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>


                                    {/* Memory chart */}
                                    <div>
                                        <h4 className="text-sm font-medium text-slate-300 mb-4">
                                            Memory RSS (MB)
                                        </h4>

                                        <ResponsiveContainer
                                            width="100%"
                                            height={250}
                                        >
                                            <LineChart data={history}>

                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    stroke="#334155"
                                                />

                                                <XAxis
                                                    dataKey="time"
                                                    stroke="#94a3b8"
                                                />

                                                <YAxis
                                                    stroke="#94a3b8"
                                                />

                                                <Tooltip
                                                    contentStyle={{
                                                        backgroundColor: "#0f172a",
                                                        border: "1px solid #334155",
                                                        borderRadius: "8px",
                                                        color: "#fff"
                                                    }}
                                                />

                                                <Line
                                                    type="monotone"
                                                    dataKey="memory"
                                                    name="Memory RSS"
                                                    stroke="#22c55e"
                                                    strokeWidth={2}
                                                    dot={true}
                                                />

                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>

                                </>
                            )}

                        </div>
                    );
                })}

            </div>

        </div>
    );
}

export default Agents;
