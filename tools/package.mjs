// Packages the built extension into two zips:
//   Zip-Files/HermidataV<manifest version>-firefox.zip         Firefox Add-ons
//   Zip-Files/HermidataV<manifest version>-chrome.zip  Chrome Web Store: same files, Chrome-only manifest
// Run through `npm run package`, which builds first. No dependencies: Node's zlib does the deflate and CRC-32.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { deflateRawSync, crc32 } from 'node:zlib';

const root = join(import.meta.dirname, '..');

// Only what the installed extension loads, plus the license. pages/, public/ and assets/styles/ are bundled
// into dist/ by Vite, so assets/icon/ is the only part of assets/ the manifest and the build reference.
// The source for store review is packaged separately by `npm run package:source`.
const INCLUDE = ['manifest.json', 'LICENSE', 'dist', 'assets/icon'];
const EXCLUDE = [/\.map$/, /\.ts$/, /(^|\/)\.env/, /secret/i, /hidden/i, /(^|\/)tests?\//];

function listFiles(path) {
    const full = join(root, path);
    if (!existsSync(full)) throw new Error(`Missing ${path}: run \`npm run build\` first`);
    if (statSync(full).isFile()) return [path];
    return readdirSync(full).flatMap(name => listFiles(`${path}/${name}`));
}

// Every entry gets the same fixed timestamp (1980-01-01 00:00, the earliest DOS date) instead of the file's mtime,
// so the same build gives a byte-identical zip on any machine or checkout.
const FIXED_TIME = 0;
const FIXED_DAY = (0 << 9) | (1 << 5) | 1;

// The Chrome Web Store rejects permissions an extension can't use, and Chrome flags keys it doesn't know. The
// root manifest.json serves both browsers, so drop what only Firefox reads from the Chrome copy.
function chromeManifest(manifest) {
    const { browser_specific_settings, author, ...chrome } = manifest;
    chrome.permissions = chrome.permissions.filter(permission => permission !== 'cookies'); // only for Firefox containers
    delete chrome.background.scripts;                                                       // Chrome runs service_worker
    return Buffer.from(JSON.stringify(chrome, null, 4) + '\n', 'utf8');
}

// `replaced` maps a path to the bytes to pack instead of the file on disk.
function buildZip(paths, replaced = {}) {
    const locals = [];
    const centrals = [];
    let offset = 0;

    for (const path of paths) {
        const data = replaced[path] ?? readFileSync(join(root, path));
        const deflated = deflateRawSync(data, { level: 9 });
        const stored = deflated.length >= data.length;   // deflate can grow tiny or already-compressed files
        const body = stored ? data : deflated;
        const name = Buffer.from(path, 'utf8');
        const crc = crc32(data);
        const time = FIXED_TIME;
        const day = FIXED_DAY;

        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);                  // version needed: 2.0
        local.writeUInt16LE(0x0800, 6);              // UTF-8 names
        local.writeUInt16LE(stored ? 0 : 8, 8);
        local.writeUInt16LE(time, 10);
        local.writeUInt16LE(day, 12);
        local.writeUInt32LE(crc, 14);
        local.writeUInt32LE(body.length, 18);
        local.writeUInt32LE(data.length, 22);
        local.writeUInt16LE(name.length, 26);
        local.writeUInt16LE(0, 28);

        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(20, 4);                // version made by
        central.writeUInt16LE(20, 6);
        central.writeUInt16LE(0x0800, 8);
        central.writeUInt16LE(stored ? 0 : 8, 10);
        central.writeUInt16LE(time, 12);
        central.writeUInt16LE(day, 14);
        central.writeUInt32LE(crc, 16);
        central.writeUInt32LE(body.length, 20);
        central.writeUInt32LE(data.length, 24);
        central.writeUInt16LE(name.length, 28);
        central.writeUInt32LE(offset, 42);           // extra, comment, disk, attributes stay 0

        locals.push(local, name, body);
        centrals.push(central, name);
        offset += local.length + name.length + body.length;
    }

    const centralSize = centrals.reduce((size, buf) => size + buf.length, 0);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(paths.length, 8);
    end.writeUInt16LE(paths.length, 10);
    end.writeUInt32LE(centralSize, 12);
    end.writeUInt32LE(offset, 16);

    return Buffer.concat([...locals, ...centrals, end]);
}

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const files = INCLUDE.flatMap(listFiles)
    .map(path => path.split(sep).join('/'))
    .filter(path => !EXCLUDE.some(pattern => pattern.test(path)))
    .sort();

const outDir = join(root, 'Zip-Files');
mkdirSync(outDir, { recursive: true });

function writeZip(name, replaced) {
    const outFile = join(outDir, name);
    const zip = buildZip(files, replaced);
    writeFileSync(outFile, zip);
    console.log(`${relative(root, outFile)}: ${files.length} files, ${(zip.length / 1024).toFixed(1)} KiB`);
}

writeZip(`HermidataV${manifest.version}-firefox.zip`);
writeZip(`HermidataV${manifest.version}-chrome.zip`, { 'manifest.json': chromeManifest(manifest) });
