// Zips the committed sources into Zip-Files/HermidataV<manifest version>-source.zip, for store reviewers (AMO asks
// for the source of minified or bundled code). Run through `npm run package:source`.
// It archives HEAD with `git archive`, so only committed, tracked files are included: commit first, or the zip
// will not match the working tree. Ignored folders (Secret*, Hidden*, dist, node_modules) are never tracked.
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..');

// Not needed to build the extension. graphify-out/ is a few MB of generated code-graph data.
const EXCLUDE = ['graphify-out', 'Hidden', 'Secret*', 'SecretTokenCodes*', '.env*', 'output'];

const { version } = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const outDir = join(root, 'Zip-Files');
const outFile = join(outDir, `HermidataV${version}-source.zip`);
mkdirSync(outDir, { recursive: true });

const dirty = execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: root, encoding: 'utf8' });
if (dirty.trim()) console.warn('Warning: uncommitted changes are not included; the archive is built from HEAD.');

execFileSync('git', [
    'archive', '--format=zip', `--output=${outFile}`, 'HEAD', '--', '.',
    ...EXCLUDE.map(pattern => `:(exclude,glob)${pattern}`),
    ...EXCLUDE.map(pattern => `:(exclude,glob)${pattern}/**`),
], { cwd: root, stdio: 'inherit' });

console.log(`${relative(root, outFile)}: ${(statSync(outFile).size / 1024).toFixed(1)} KiB`);
