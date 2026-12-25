// Copies the key from your .env into the public site's secret store on Cloudflare. Run it yourself, once.
import { spawnSync } from 'node:child_process';
import { loadEnv } from '../lib/env.js';
const { key } = loadEnv();
if (!key) { console.error('No key yet. Paste your Sarvam key into the .env file first.'); process.exit(1); }
process.exit(spawnSync('npx --yes wrangler secret put SARVAM_API_KEY', { input: key, stdio: ['pipe', 'inherit', 'inherit'], shell: true }).status ?? 1);
