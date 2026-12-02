import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { createDirectClient } from './db';

dotenv.config({ path: '.env.local' });
dotenv.config();

async function runMigration() {
  const neonDir = path.resolve(process.cwd(), 'neon');
  const files = fs
    .readdirSync(neonDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const client = createDirectClient();
  await client.connect();
  try {
    for (const file of files) {
      const sql = fs.readFileSync(path.join(neonDir, file), 'utf8');
      await client.query(sql);
      console.log(`Applied neon/${file} via direct connection.`);
    }
  } finally {
    await client.end();
  }
}

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
