
import { collectMetrics } from "./src/collector.js";

console.log("SystemPulse Collector Test");

// First reading establishes the CPU baseline
collectMetrics();

console.log("Collecting metrics...");

// Generate some CPU activity
const start = Date.now();

while (Date.now() - start < 500) {
    Math.sqrt(Math.random() * 100000);
}

// Wait before taking the next reading
setTimeout(() => {
    const metrics = collectMetrics();

    console.log("\nCollected Metrics:");
    console.log(metrics);

}, 1000);
