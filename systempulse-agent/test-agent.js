import "dotenv/config";
import { initSystemPulse } from "./src/index.js";
import "dotenv/config";

console.log(
    "API key loaded:",
    Boolean(process.env.SYSTEMPULSE_API_KEY)
);

const agent = initSystemPulse({
    endpoint: "http://localhost:5000",
    apiKey: process.env.SYSTEMPULSE_API_KEY,
    interval: 30000
});

process.on("SIGINT", () => {
    agent.stop();
    process.exit(0);
});