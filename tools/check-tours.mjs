// Looks whether one of the tours has a newer version on GitHub than the website shows, and if so starts the deployment.
// Runs by itself on GitHub (.github/workflows/check-tours.yml).   By hand, only looking:  node tools/check-tours.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import config from '../parks.config.mjs';
import { login } from './fetch-parks.mjs';
const TRIES = 3, run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();

// The same version is not started twice, and one that cannot be put online is not tried for ever
export function decide(news, runs) {
  const same = runs.filter(r => r.displayTitle.endsWith(': ' + news));
  return same.some(r => r.status !== 'completed') ? 'running' : same.length >= TRIES ? 'give up' : 'start';
}

// versions.json is written by the deployment: which version of each tour is online
async function versionsOnline(site) {
  for (let n = 1; ; n++) {
    const res = await fetch(`${site}/versions.json?${Date.now()}`, { signal: AbortSignal.timeout(20000) }).catch(e => ({ status: e.message }));
    if (res.ok) return res.json();
    if (res.status === 404) return {};
    if (n === 3) throw new Error(`${site} does not answer (${res.status}). Looking again next time.`);
    await new Promise(r => setTimeout(r, 5000));
  }
}

async function main() {
  const online = await versionsOnline((process.env.SITE || config.url).replace(/\/+$/, '')), news = [];
  for (const p of config.parks) {
    const now = run('git', [...login, 'ls-remote', `https://github.com/${p.repo}.git`, 'HEAD']).split(/\s/)[0];
    if (!/^[0-9a-f]{40}$/.test(now)) throw new Error(`${p.repo}: no version found`);
    if (online[p.slug] !== now) news.push(`${p.name} ${now.slice(0, 7)}`);
    console.log(`/${p.slug}/  online ${(online[p.slug] || 'unknown').slice(0, 7)}, on GitHub ${now.slice(0, 7)}${online[p.slug] === now ? '' : '  <- new'}`);
  }
  const what = news.join(', ');
  if (!what) return console.log('The website is up to date.');
  if (!process.argv.includes('--deploy')) return;
  const next = decide(what, JSON.parse(run('gh', ['run', 'list', '--workflow', 'deploy.yml', '--limit', '50', '--json', 'displayTitle,status'])));
  if (next === 'running') return console.log('Its deployment is already running.');
  if (next === 'give up') return console.log(`::warning::${what} could not be put online in ${TRIES} tries. See the failed runs of "Deploy portal".`);
  run('gh', ['workflow', 'run', 'deploy.yml', '-f', `tours=${what}`]);
  console.log(`Deployment started: ${what}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
