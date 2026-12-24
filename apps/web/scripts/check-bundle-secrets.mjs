// Fails when a built file contains a server-only key.
// Usage: node apps/web/scripts/check-bundle-secrets.mjs apps/web/dist
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const directory = process.argv[2];
if (!directory) {
  console.error('Usage: node apps/web/scripts/check-bundle-secrets.mjs <directory>');
  process.exit(2);
}

const SECRET_KEY = /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{8,}|\bsb_secret_[A-Za-z0-9_-]{8,}/;
const JWT = /\beyJ[A-Za-z0-9_-]+\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g;

function hasSecret(text) {
  if (SECRET_KEY.test(text)) return true;
  // Older Supabase keys are JWTs: the public and the admin one differ by their role.
  return [...text.matchAll(JWT)].some(([, payload]) =>
    Buffer.from(payload, 'base64url').toString().includes('service_role'),
  );
}

const entries = await readdir(directory, { recursive: true, withFileTypes: true });
const files = entries.filter((entry) => entry.isFile());
if (files.length === 0) {
  console.error(`No file in ${directory}: build the site first`);
  process.exit(2);
}

const leaking = [];
for (const file of files) {
  const path = join(file.parentPath, file.name);
  if (hasSecret(await readFile(path, 'utf8'))) leaking.push(path);
}

if (leaking.length > 0) {
  // The key itself is never printed: CI logs are public.
  console.error(`Server-only key found in:\n${leaking.join('\n')}`);
  process.exit(1);
}
console.log(`No server-only key in ${files.length} files`);
