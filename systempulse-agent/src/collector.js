
import os from "node:os";

// Get the number of logical CPU cores
const cpuCount = os.availableParallelism
    ? os.availableParallelism()
    : os.cpus().length;

// Store the previous CPU measurements
let previousCpuUsage = process.cpuUsage();
let previousTime = process.hrtime.bigint();

export const collectMetrics = () => {

    // Take current CPU measurements
    const currentCpuUsage = process.cpuUsage();
    const currentTime = process.hrtime.bigint();

    // Calculate CPU time consumed since the previous sample
    const cpuTimeUsed =
        (currentCpuUsage.user - previousCpuUsage.user) +
        (currentCpuUsage.system - previousCpuUsage.system);

    // Calculate elapsed time in microseconds
    const elapsedTime =
        Number(currentTime - previousTime) / 1000;

    // Calculate CPU utilization
    const cpuUsagePercent = elapsedTime > 0
        ? (cpuTimeUsed / elapsedTime / cpuCount) * 100
        : 0;

    // Update previous measurements
    previousCpuUsage = currentCpuUsage;
    previousTime = currentTime;

    // Collect memory measurements
    const memory = process.memoryUsage();

    return {
        cpu_usage_percent: Number(
            Math.max(0, Math.min(100, cpuUsagePercent)).toFixed(2)
        ),
        memory_rss_bytes: memory.rss,
        heap_used_bytes: memory.heapUsed,
        heap_total_bytes: memory.heapTotal
    };
};
