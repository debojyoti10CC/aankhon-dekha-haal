import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);

/** Minimal .env reader. Real environment variables win over the file. */
export function loadEnv() {
  let text = '';
  try { text = readFileSync(new URL('.env', root), 'utf8'); } catch { /* no .env yet */ }
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return {
    key: process.env.SARVAM_API_KEY || '',
    cap: Number(process.env.CREDIT_CAP) > 0 ? Number(process.env.CREDIT_CAP) : 400,
    port: Number(process.env.PORT) || 5173,
  };
}
