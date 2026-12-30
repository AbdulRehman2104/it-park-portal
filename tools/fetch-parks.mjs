// Fetches the tour repositories named in parks.config.mjs into _sources/. Used by the automatic deployment on GitHub.
// A private tour repository needs the secret PARKS_TOKEN (a GitHub token that may read it).
import { spawn, execFileSync } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import config from '../parks.config.mjs';
const to = join(dirname(dirname(fileURLToPath(import.meta.url))), '_sources'), token = process.env.PARKS_TOKEN;
export const login = token ? ['-c', `http.extraHeader=Authorization: Basic ${Buffer.from('x-access-token:' + token).toString('base64')}`] : [];

async function fetchAll() {
  const missing = config.parks.filter(p => !p.repo);
  if (missing.length) throw new Error(`No GitHub repository for ${missing.map(p => p.name).join(', ')}: fill in "repo" in parks.config.mjs`);
  rmSync(to, { recursive: true, force: true }); mkdirSync(to);
  const versions = {};
  await Promise.all(config.parks.map(p => new Promise((ok, no) => {
    const git = spawn('git', [...login, 'clone', '--depth', '1', '--quiet', `https://github.com/${p.repo}.git`, join(to, p.slug)], { stdio: 'inherit' });
    git.on('close', c => {
      if (c) return no(new Error(`${p.repo} could not be fetched`));
      versions[p.slug] = execFileSync('git', ['-C', join(to, p.slug), 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
      console.log(`${p.slug}  from ${p.repo}, version ${versions[p.slug].slice(0, 7)}`); ok();
    });
  })));
  writeFileSync(join(to, 'versions.json'), JSON.stringify(versions, null, 1) + '\n');       // goes online with the site; check-tours.mjs compares with it
}
if (process.argv[1] === fileURLToPath(import.meta.url)) fetchAll().catch(e => { console.error(e.message); process.exit(1); });
