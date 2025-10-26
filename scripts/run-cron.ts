import "dotenv/config";
import { startCron } from "../src/lib/scheduler";
import { refreshAllGroups } from "../src/lib/services/genetics";

const run = async () => {
  console.log("Running scheduled refresh once...");
  await refreshAllGroups();
  console.log("Scheduling recurring job...");
  startCron();
};

run().catch((error) => {
  console.error("Cron runner failed", error);
  process.exit(1);
});
