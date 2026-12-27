
import { collectMetrics } from "./collector.js";
import { createReporter } from "./reporter.js";

export const initSystemPulse = ({
    endpoint,
    apiKey,
    interval = 30000
}) => {

    if (!Number.isInteger(interval) || interval < 10000) {
        throw new Error("Interval must be at least 10000 milliseconds.");
    }

    const reporter = createReporter({
        endpoint,
        apiKey
    });

    console.log("SystemPulse Agent initialized.");

    let stopped = false;
    let running = false;

    const runMonitoringCycle = async () => {

        // Prevent overlapping monitoring cycles
        if (stopped || running) return;

        running = true;

        try {
            // Collect runtime metrics
            const metrics = collectMetrics();

            // Send heartbeat
            await reporter.sendHeartbeat();

            // Send CPU and memory metrics
            await reporter.sendMetrics(metrics);

            console.log("SystemPulse metrics reported:", metrics);

        } catch (error) {
            console.error(
                "SystemPulse reporting failed:",
                error.message
            );
        } finally {
            running = false;
        }
    };

    // Run immediately
    runMonitoringCycle();

    // Repeat at configured interval
    const timer = setInterval(
        runMonitoringCycle,
        interval
    );

    // Allow the application to stop the agent
    const stop = () => {
        stopped = true;
        clearInterval(timer);
        console.log("SystemPulse Agent stopped.");
    };

    return { stop };
};
