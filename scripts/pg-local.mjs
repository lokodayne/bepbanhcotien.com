import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";

const ROOT = process.cwd();
const PG_DIR = path.join(ROOT, ".local-pg");
const PID_FILE = path.join(ROOT, ".pg-local.pid");
const PORT = Number(process.env.PG_LOCAL_PORT || 54329);
const DB_NAME = "bepbanh";

function isPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

async function start() {
  if (await isPortOpen(PORT)) {
    console.log(`[pg-local] PostgreSQL already listening on 127.0.0.1:${PORT}`);
    return;
  }

  const pg = new EmbeddedPostgres({
    databaseDir: PG_DIR,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: (msg) => {
      if (process.env.PG_LOCAL_VERBOSE === "1") console.log(msg);
    },
  });

  const pgVersionFile = path.join(PG_DIR, "PG_VERSION");
  if (!fs.existsSync(pgVersionFile)) {
    await pg.initialise();
  } else {
    const stalePid = path.join(PG_DIR, "postmaster.pid");
    if (fs.existsSync(stalePid)) {
      fs.unlinkSync(stalePid);
    }
  }
  await pg.start();

  try {
    await pg.createDatabase(DB_NAME);
    console.log(`[pg-local] Created database "${DB_NAME}"`);
  } catch {
    // Database already exists
  }

  fs.writeFileSync(PID_FILE, String(process.pid), "utf8");
  console.log(`[pg-local] PostgreSQL running on 127.0.0.1:${PORT} (data: ${PG_DIR})`);

  if (process.argv.includes("--daemon")) {
    const shutdown = async () => {
      await pg.stop();
      if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
      process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
    // Keep alive
    setInterval(() => {}, 60_000);
  } else {
    // Detach notice: embedded-postgres runs as a child process that exits when parent exits unless --daemon
    // When called without --daemon, keep running if --hold is passed, else stop cleanly after verifying init
    console.log(`[pg-local] Use "node scripts/pg-local.mjs start --daemon" to keep running in background.`);
  }
}

async function status() {
  const open = await isPortOpen(PORT);
  console.log(`[pg-local] 127.0.0.1:${PORT} -> ${open ? "RUNNING" : "STOPPED"}`);
  process.exit(open ? 0 : 1);
}

const cmd = process.argv[2] || "start";
if (cmd === "start") {
  start().catch((err) => {
    console.error("[pg-local] Error:", err);
    process.exit(1);
  });
} else if (cmd === "status") {
  status();
} else {
  console.log("Usage: node scripts/pg-local.mjs [start --daemon|status]");
}
