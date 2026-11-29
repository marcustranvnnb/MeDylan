import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

type Layer =
  | 'design'
  | 'engine'
  | 'data'
  | 'route'
  | 'view'
  | 'game-ui'
  | 'db-migration'
  | 'tooling';

interface FileEntry {
  path: string;
  layer: Layer;
  hash: string;
  lines: number;
  bytes: number;
  exports: string[];
}

interface Manifest {
  version: string;
  generatedAt: string;
  totalFiles: number;
  totalLines: number;
  layers: Record<Layer, number>;
  files: Record<string, FileEntry>;
}

interface SnapshotRecord {
  timestamp: string;
  added: string[];
  modified: string[];
  removed: string[];
}

const ROOT = process.cwd();
const BRAIN_DIR = path.join(ROOT, 'brain');
const MANIFEST_PATH = path.join(BRAIN_DIR, 'MANIFEST.json');
const TRACKER_PATH = path.join(BRAIN_DIR, 'TRACKER.md');

const ROOT_CONFIG_FILES = [
  'package.json',
  'next.config.ts',
  'tsconfig.json',
  'vercel.json',
  'eslint.config.mjs',
  'postcss.config.mjs',
];

const SCAN_DIRS = ['src', path.join('supabase', 'migrations'), 'scripts'];

function toPosix(relPath: string): string {
  return relPath.split(path.sep).join('/');
}

function classifyLayer(posixPath: string): Layer {
  if (posixPath.startsWith('src/design/')) return 'design';
  if (posixPath.startsWith('src/lib/games/')) return 'engine';
  if (posixPath.startsWith('src/lib/')) return 'data';
  if (posixPath.startsWith('src/app/')) return 'route';
  if (posixPath.startsWith('src/components/games/')) return 'game-ui';
  if (posixPath.startsWith('src/components/')) return 'view';
  if (posixPath === 'src/proxy.ts') return 'route';
  if (posixPath.startsWith('supabase/migrations/')) return 'db-migration';
  return 'tooling';
}

function extractExports(content: string): string[] {
  const names = new Set<string>();
  const declRe =
    /export\s+(?:default\s+)?(?:async\s+)?(?:function|const|let|class|type|interface|enum)\s+([A-Za-z0-9_]+)/g;
  let match: RegExpExecArray | null = null;
  while ((match = declRe.exec(content)) !== null) {
    names.add(match[1]);
  }
  return Array.from(names).sort();
}

function collectFiles(dirAbs: string, out: string[]) {
  if (!fs.existsSync(dirAbs)) return;
  const entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === '.git') {
      continue;
    }
    const full = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (entry.isFile()) {
      if (/\.(ts|tsx|mts|css|sql|json|mjs)$/.test(entry.name)) {
        out.push(full);
      }
    }
  }
}

function buildCurrentEntries(): Record<string, FileEntry> {
  const absFiles: string[] = [];
  for (const rel of ROOT_CONFIG_FILES) {
    const abs = path.join(ROOT, rel);
    if (fs.existsSync(abs)) absFiles.push(abs);
  }
  for (const dirRel of SCAN_DIRS) {
    collectFiles(path.join(ROOT, dirRel), absFiles);
  }

  const entries: Record<string, FileEntry> = {};
  for (const abs of absFiles) {
    const relPosix = toPosix(path.relative(ROOT, abs));
    const raw = fs.readFileSync(abs);
    const text = raw.toString('utf8');
    const hash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12);
    const lines = text.length === 0 ? 0 : text.split(/\r?\n/).length;
    entries[relPosix] = {
      path: relPosix,
      layer: classifyLayer(relPosix),
      hash,
      lines,
      bytes: raw.byteLength,
      exports: extractExports(text),
    };
  }
  return Object.fromEntries(
    Object.entries(entries).sort(([a], [b]) => a.localeCompare(b))
  );
}

function parsePreviousHistory(trackerContent: string): string {
  const marker = '## Change Tracking History';
  const idx = trackerContent.indexOf(marker);
  if (idx === -1) return '';
  return trackerContent.slice(idx + marker.length).trim();
}

function main() {
  fs.mkdirSync(BRAIN_DIR, { recursive: true });

  const prevManifest: Manifest | null = fs.existsSync(MANIFEST_PATH)
    ? (JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as Manifest)
    : null;

  const pkg = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')
  ) as { version?: string };

  const currentFiles = buildCurrentEntries();
  const prevFiles = prevManifest?.files ?? {};

  const added: string[] = [];
  const modified: string[] = [];
  const removed: string[] = [];

  for (const [key, cur] of Object.entries(currentFiles)) {
    const prev = prevFiles[key];
    if (!prev) {
      added.push(key);
    } else if (prev.hash !== cur.hash) {
      modified.push(key);
    }
  }
  for (const key of Object.keys(prevFiles)) {
    if (!currentFiles[key]) {
      removed.push(key);
    }
  }

  const layers: Record<Layer, number> = {
    design: 0,
    engine: 0,
    data: 0,
    route: 0,
    view: 0,
    'game-ui': 0,
    'db-migration': 0,
    tooling: 0,
  };
  let totalLines = 0;
  for (const entry of Object.values(currentFiles)) {
    layers[entry.layer] += 1;
    totalLines += entry.lines;
  }

  const now = new Date().toISOString();
  const nextManifest: Manifest = {
    version: pkg.version ?? '0.2.0',
    generatedAt: prevManifest && added.length === 0 && modified.length === 0 && removed.length === 0
      ? prevManifest.generatedAt
      : now,
    totalFiles: Object.keys(currentFiles).length,
    totalLines,
    layers,
    files: currentFiles,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(nextManifest, null, 2) + '\n', 'utf8');

  const prevHistory = fs.existsSync(TRACKER_PATH)
    ? parsePreviousHistory(fs.readFileSync(TRACKER_PATH, 'utf8'))
    : '';

  const hasDiff = added.length > 0 || modified.length > 0 || removed.length > 0;
  const snapshot: SnapshotRecord | null =
    !prevManifest || hasDiff
      ? { timestamp: now, added, modified, removed }
      : null;

  let snapshotBlock = '';
  if (snapshot) {
    const lines: string[] = [`### Snapshot \`${snapshot.timestamp}\``];
    lines.push(
      `- Summary: **+${snapshot.added.length}** added, **~${snapshot.modified.length}** modified, **-${snapshot.removed.length}** removed`
    );
    if (snapshot.added.length > 0) {
      lines.push(`- Added: ${snapshot.added.slice(0, 25).map((f) => `\`${f}\``).join(', ')}${snapshot.added.length > 25 ? ` (+${snapshot.added.length - 25} more)` : ''}`);
    }
    if (snapshot.modified.length > 0) {
      lines.push(`- Modified: ${snapshot.modified.slice(0, 25).map((f) => `\`${f}\``).join(', ')}${snapshot.modified.length > 25 ? ` (+${snapshot.modified.length - 25} more)` : ''}`);
    }
    if (snapshot.removed.length > 0) {
      lines.push(`- Removed: ${snapshot.removed.map((f) => `\`${f}\``).join(', ')}`);
    }
    snapshotBlock = lines.join('\n');
  }

  const layerRows = (Object.entries(layers) as [Layer, number][])
    .map(([layer, count]) => `| \`${layer}\` | ${count} |`)
    .join('\n');

  const fileRows = Object.values(currentFiles)
    .map((f) => {
      const exp =
        f.exports.length > 0
          ? f.exports.slice(0, 6).join(', ') + (f.exports.length > 6 ? ', …' : '')
          : '—';
      return `| \`${f.path}\` | \`${f.layer}\` | ${f.lines} | \`${f.hash}\` | ${exp} |`;
    })
    .join('\n');

  const historySection = [snapshotBlock, prevHistory].filter(Boolean).join('\n\n');

  const trackerMd = `# MeDylan Living Brain — File & Change Tracker

> Auto-generated by \`npm run brain:sync\` (\`scripts/sync-brain.mts\`). Do not hand-edit the manifest table; run \`npm run brain:sync\` after changing code.

- **Version**: \`${nextManifest.version}\`
- **Last Sync**: \`${nextManifest.generatedAt}\`
- **Tracked Files**: **${nextManifest.totalFiles}**
- **Total Lines**: **${nextManifest.totalLines.toLocaleString()}**

## Layer Breakdown

| Layer | Files |
| --- | ---: |
${layerRows}

## Tracked File Index

| Path | Layer | Lines | Hash | Exports |
| --- | --- | ---: | --- | --- |
${fileRows}

## Change Tracking History

${historySection || '_No changes recorded yet._'}
`;

  fs.writeFileSync(TRACKER_PATH, trackerMd, 'utf8');
  console.log(
    `[brain:sync] Tracked ${nextManifest.totalFiles} files (${nextManifest.totalLines} lines). Diff: +${added.length} ~${modified.length} -${removed.length}`
  );
}

main();
