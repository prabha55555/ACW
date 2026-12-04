// npm run check:env  — reads .env, .env.local and the shell environment, and reports what is missing or wrong.
// It never prints a secret value. Exit code 1 if anything required is missing or a secret is exposed.
import fs from 'node:fs';
import { ENV_VARS, checkEnv } from '../shared/envSpec';

function parseDotenv(file: string): Record<string, string> {
  if (!fs.existsSync(file)) return {};
  const out: Record<string, string> = {};
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    out[line.slice(0, eq).trim()] = val;
  }
  return out;
}

const files = ['.env', '.env.local'].filter((f) => fs.existsSync(f));
const env: Record<string, string | undefined> = { ...parseDotenv('.env'), ...parseDotenv('.env.local'), ...Object.fromEntries(ENV_VARS.filter((v) => process.env[v.name]).map((v) => [v.name, process.env[v.name]])) };

console.log(files.length ? `Reading: ${files.join(', ')} (and the shell environment)\n` : 'No .env file found (copy .env.example to .env). Checking the shell environment only.\n');

const findings = checkEnv(env);
const icon = { ok: 'OK   ', warn: 'WARN ', error: 'FIX  ' } as const;
for (const group of ['Supabase', 'Razorpay', 'Email', 'Site', 'Optional'] as const) {
  const names = new Set(ENV_VARS.filter((v) => v.group === group).map((v) => v.name));
  const rows = findings.filter((f) => names.has(f.name));
  if (!rows.length) { console.log(`${group}: all good`); continue; }
  console.log(`${group}:`);
  for (const f of rows) console.log(`  ${icon[f.level]} ${f.name}: ${f.message}`);
}
const rest = findings.filter((f) => !ENV_VARS.some((v) => v.name === f.name));
for (const f of rest) console.log(`${icon[f.level]} ${f.name}: ${f.message}`);

const errors = findings.filter((f) => f.level === 'error').length;
const warns = findings.filter((f) => f.level === 'warn').length;
console.log(`\n${errors} to fix, ${warns} to review.`);
console.log('Variables starting with VITE_ are read at build time: after changing one in Vercel, redeploy.');
process.exit(errors ? 1 : 0);
