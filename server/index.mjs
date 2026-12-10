import { createApp } from './app.mjs';
import { createDatabase } from './db.mjs';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

async function main() {
  const db = await createDatabase();
  const app = createApp(db);

  const server = app.listen(port, host, () => {
    console.log(
      `[CyberSim] Full-stack server listening on http://${host}:${port} (storage: ${db.kind})`
    );
    if (db.kind === 'file') {
      console.log(
        '[CyberSim] Tip: Set DATABASE_URL (Neon / Supabase PostgreSQL) for persistent cloud storage across container restarts.'
      );
    }
  });

  const shutdown = async (signal) => {
    console.log(`[CyberSim] Received ${signal}, shutting down...`);
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[CyberSim] Fatal startup error:', err);
  process.exit(1);
});
