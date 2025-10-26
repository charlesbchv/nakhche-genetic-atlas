import cron from "node-cron";
import { refreshAllGroups } from "./services/genetics";

let cronStarted = false;

const CRON_SCHEDULE = "0 */8 * * *"; // every 8 hours

export const startCron = () => {
  if (cronStarted) {
    return;
  }

  if (process.env.NODE_ENV === "test") {
    return;
  }

  cron.schedule(
    CRON_SCHEDULE,
    async () => {
      try {
        await refreshAllGroups();
      } catch (error) {
        console.error("Scheduled refresh failed", error);
      }
    },
    {
      timezone: "UTC"
    }
  );

  cronStarted = true;
};
