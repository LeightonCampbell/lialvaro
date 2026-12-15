/**
 * Production builds prerender /request-quote/ and /contact/ and bake
 * TURNSTILE_SITE_KEY into the HTML. Without the key, the cf-turnstile widget
 * is omitted. /account/ is server-rendered, so its widget is decided at
 * request time from the Worker secret.
 *
 * This script no-ops unless REQUIRE_TURNSTILE=1 (set by `npm run deploy`).
 * CI runs `npm run build` without that flag and must stay green.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.REQUIRE_TURNSTILE !== '1') {
  console.log('Turnstile HTML check skipped. Set REQUIRE_TURNSTILE=1 to require the widget.');
  process.exit(0);
}

const root = 'dist';
if (!existsSync(root)) {
  console.error('REQUIRE_TURNSTILE=1 but dist/ is missing. Run the build first.');
  process.exit(1);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const files = walk(root);
const needed = ['request-quote/index.html', 'contact/index.html'];
const failures = [];

for (const suffix of needed) {
  const matches = files.filter((path) => path.replaceAll('\\', '/').endsWith(suffix));
  if (!matches.length) {
    failures.push(`No built HTML found for ${suffix}. Set TURNSTILE_SITE_KEY before the production build.`);
    continue;
  }
  for (const path of matches) {
    const html = readFileSync(path, 'utf8');
    if (!html.includes('cf-turnstile')) {
      failures.push(`${path} is missing the cf-turnstile widget. Set TURNSTILE_SITE_KEY and rebuild.`);
    }
  }
}

const accountHtml = files.filter((path) => path.replaceAll('\\', '/').endsWith('account/index.html'));
for (const path of accountHtml) {
  const html = readFileSync(path, 'utf8');
  if (!html.includes('cf-turnstile')) {
    failures.push(`${path} is missing the cf-turnstile widget.`);
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log('Turnstile widget is present on the prerendered quote and contact pages.');
