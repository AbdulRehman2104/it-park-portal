// Fetches the tour repositories named in parks.config.mjs into _sources/. Used by the automatic deployment on GitHub.
// A private tour repository needs the secret PARKS_TOKEN (a GitHub token that may read it).
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import config from '../parks.config.mjs';
const to = join(dirname(dirname(fileURLToPath(import.meta.url))), '_sources'), token = process.env.PARKS_TOKEN;
const missing = config.parks.filter(p => !p.repo);
if (missing.length) { console.error(`No GitHub repository for ${missing.map(p => p.name).join(', ')}: fill in "repo" in parks.config.mjs`); process.exit(1); }
rmSync(to, { recursive: true, force: true }); mkdirSync(to);
await Promise.all(config.parks.map(p => new Promise((ok, no) => {
  const login = token ? ['-c', `http.extraHeader=Authorization: Basic ${Buffer.from('x-access-token:' + token).toString('base64')}`] : [];
  const git = spawn('git', [...login, 'clone', '--depth', '1', '--quiet', `https://github.com/${p.repo}.git`, join(to, p.slug)], { stdio: 'inherit' });
  git.on('close', c => c ? no(new Error(`${p.repo} could not be fetched`)) : (console.log(`${p.slug}  from ${p.repo}`), ok()));
}))).catch(e => { console.error(e.message); process.exit(1); });
