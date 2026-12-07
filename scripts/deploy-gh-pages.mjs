// Publish dist/ to the gh-pages branch (GitHub Pages).
//
// Why not the gh-pages CLI: before copying the new build it deletes the old
// one with a single `git rm -- <every file>` command. The site is ~1,000 files,
// which overflows the Windows command-line limit (spawn ENAMETOOLONG), so
// `npm run deploy` failed on Windows. gh-pages 6.3.0 is the latest release and
// still does this. Here gh-pages runs with `add: true` (skip that removal),
// and beforeAdd removes only the files the new build no longer has, in batches.
//
// Usage:
//   npm run deploy -- -m "Deploy the thing (esassoc/cb-fish-design#123)"
//   npm run deploy -- --dry-run   # commit in gh-pages' cache only, no push
// predeploy runs `handoff check && astro build` first. Keep the build there,
// not chained in front of this script in "deploy": on Windows, npm escapes the
// arguments for cmd.exe, and after `astro build && ...` (astro is a .cmd shim)
// that escaping survives, so the -m message arrived as "^Deploy^ the^ thing^ ...".
// Running this script directly (`node scripts/deploy-gh-pages.mjs ...`) also
// works, but builds nothing: run `astro build` first.
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ghpages from 'gh-pages';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const mIdx = args.findIndex((a) => a === '-m' || a === '--message');
const message = mIdx >= 0 && args[mIdx + 1] ? args[mIdx + 1] : 'Deploy';

if (!existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html not found: run `astro build` first.');
  process.exit(1);
}

// Keep each `git rm` well under Windows' 32,767-character limit.
const MAX_ARGS_CHARS = 8000;

async function removeStaleFiles(git) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: git.cwd, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const stale = tracked.filter((f) => !existsSync(path.join(dist, f)));
  let batch = [];
  let len = 0;
  for (const f of stale) {
    if (batch.length && len + f.length + 1 > MAX_ARGS_CHARS) {
      await git.rm(batch);
      batch = [];
      len = 0;
    }
    batch.push(f);
    len += f.length + 1;
  }
  if (batch.length) await git.rm(batch);
  console.log(`Removed ${stale.length} file(s) the new build no longer has.`);
}

ghpages.publish(
  dist,
  {
    dotfiles: true,
    add: true,
    beforeAdd: removeStaleFiles,
    message,
    push: !dryRun,
    logger: (msg) => console.log(msg),
  },
  (err) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    console.log(dryRun ? 'Dry run: committed in the gh-pages cache, not pushed.' : 'Published to gh-pages.');
  },
);
