// npm run deploy: builds the site and publishes it to the gh-pages branch (GitHub Pages).
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
const out = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const [url, name, email] = [out('remote', 'get-url', 'origin'), out('config', 'user.name'), out('config', 'user.email')];
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' }); // empties dist first
writeFileSync('dist/.nojekyll', '');
const git = (...a) => execFileSync('git', ['-c', `user.name=${name}`, '-c', `user.email=${email}`, '-c', 'core.autocrlf=false', ...a], { cwd: 'dist', stdio: 'inherit' });
git('init', '-q', '-b', 'gh-pages');
git('add', '-A');
git('commit', '-q', '-m', 'Publish site');
git('push', '-f', url, 'gh-pages'); // this branch only ever holds the built site
rmSync('dist/.git', { recursive: true, force: true });
