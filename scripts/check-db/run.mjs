// Database-level checks of the real actions and queries, with Clerk, Next and Resend stubbed.
// Development database only: it writes test rows and removes them again. No real email is sent.
import { spawnSync } from "node:child_process";

if (process.env.ALLOW_DB_CHECK !== "1" || process.env.VERCEL_ENV === "production") {
  console.error("Refusing to run. Set ALLOW_DB_CHECK=1 on a development database only.");
  process.exit(1);
}
const { status } = spawnSync(
  process.execPath,
  ["--env-file=.env.local", "--import", "tsx", "scripts/check-db/check.ts"],
  {
    stdio: "inherit",
    env: { ...process.env, TSX_TSCONFIG_PATH: "scripts/check-db/tsconfig.json", NODE_OPTIONS: "--conditions=react-server" },
  },
);
process.exit(status ?? 1);
