// Checks that a host serves the site the way the app relies on.
// Usage: node apps/web/scripts/check-hosting.mjs https://example.com
// Rules: openspec/changes/site-on-cloudflare/specs/web-hosting/spec.md

const target = process.argv[2];
if (!target) {
  console.error('Usage: node apps/web/scripts/check-hosting.mjs <url>');
  process.exit(2);
}

async function read(path) {
  const response = await fetch(new URL(path, target), {
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  });
  return {
    status: response.status,
    type: response.headers.get('content-type') ?? '',
    cache: response.headers.get('cache-control') ?? '',
    location: response.headers.get('location'),
    body: await response.text(),
  };
}

const failures = [];

async function check(name, path, findProblem) {
  let problem;
  try {
    problem = findProblem(await read(path));
  } catch (error) {
    problem = `no answer (${error instanceof Error ? error.message : String(error)})`;
  }
  console.log(`${problem ? 'FAIL' : 'ok  '} ${path} - ${name}${problem ? `: ${problem}` : ''}`);
  if (problem) failures.push(path);
}

function served(response, type) {
  if (response.location) return `redirects to ${response.location}`;
  if (response.status !== 200) return `answers ${response.status}`;
  if (!response.type.includes(type)) return `is served as "${response.type}"`;
  return null;
}

const isApp = (response) => response.body.includes('id="root"');

const servesApp = (response) =>
  served(response, 'text/html') ?? (isApp(response) ? null : 'is not the app');

const isRevalidated = (response) =>
  /max-age=0|no-cache/.test(response.cache) ? null : `is cached with "${response.cache}"`;

await check('home page, revalidated', '/', (r) => servesApp(r) ?? isRevalidated(r));
await check('invitation link', '/event/abc/join', servesApp);
await check('return from the sign-in email', '/auth/callback?code=abc', servesApp);
await check('home page kept for offline use', '/index.html', servesApp);
await check('offline page', '/offline.html', (r) =>
  served(r, 'text/html') ?? (isApp(r) ? 'is the app, not the offline page' : null),
);
await check('service worker, revalidated', '/sw.js', (r) =>
  served(r, 'javascript') ?? isRevalidated(r),
);
await check('install manifest', '/manifest.webmanifest', (r) => served(r, 'json'));
// lazyWithRetry.ts reloads the page when a missing chunk is not JavaScript.
await check('code file from an older version', '/assets/removed-chunk.js', (r) =>
  r.type.includes('javascript') && r.status === 200 ? 'is served as JavaScript' : null,
);

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed on ${target}`);
  process.exit(1);
}
console.log(`\nAll checks passed on ${target}`);
