
export const createReporter = ({
    endpoint,
    apiKey,
    timeoutMs = 5000
}) => {

    if (!endpoint || !apiKey) {
        throw new Error("SystemPulse endpoint and API key are required.");
    }

    const baseUrl = new URL(endpoint);

    // Require HTTPS in production.
    // Allow HTTP only for local development.
    const isLocal =
        baseUrl.hostname === "localhost" ||
        baseUrl.hostname === "127.0.0.1" ||
        baseUrl.hostname === "::1";

    if (
        baseUrl.protocol !== "https:" &&
        !(baseUrl.protocol === "http:" && isLocal)
    ) {
        throw new Error("SystemPulse endpoint must use HTTPS.");
    }

    // Common function for sending requests
    const sendRequest = async (path, payload = {}) => {

        const response = await fetch(
            new URL(path, baseUrl),
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Agent ${apiKey}`
                },

                body: JSON.stringify(payload),

                signal: AbortSignal.timeout(timeoutMs)
            }
        );

        if (!response.ok) {
            throw new Error(
                `SystemPulse request failed: HTTP ${response.status}`
            );
        }

        return response.json();
    };

    // Send agent heartbeat with version
    const sendHeartbeat = async (agentVersion) => {
        return sendRequest("/api/agents/heartbeat", {
            agent_version: agentVersion
        });
    };

    // Send CPU and memory metrics
    const sendMetrics = async (metrics) => {
        return sendRequest("/api/agents/metrics", metrics);
    };

    return {
        sendHeartbeat,
        sendMetrics
    };
};
