// Usage, from server/:
//   node legacy/import.mjs <copy.csv> <event|league> <id> <output.sql>
// The copy and the output hold real names: keep both outside this public repository.
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { convert, readCopy } from './convert.ts';

const [copyPath, kind, id, outputPath] = process.argv.slice(2);
if (!outputPath || !['event', 'league'].includes(kind)) {
  console.error('Usage: node legacy/import.mjs <copy.csv> <event|league> <id> <output.sql>');
  process.exit(1);
}

const repository = resolve(import.meta.dirname, '../..');
if (!relative(repository, resolve(outputPath)).startsWith('..')) {
  console.error('Write the output outside the repository: it holds real names.');
  process.exit(1);
}

try {
  const { sql, summary } = convert(readCopy(readFileSync(copyPath, 'utf8')), kind, id, () =>
    randomBytes(16).toString('base64url'),
  );
  writeFileSync(outputPath, sql, { flag: 'wx' }); // never over an existing file
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  console.error(`Nothing was written. ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
