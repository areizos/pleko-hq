/* The app opens https://360.pleko.es/ (see "server.url" in capacitor.config.json), so www/ only holds
   the small page shown when the phone is offline or the site cannot be reached. Run: npm run sync */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const www = join(dirname(fileURLToPath(import.meta.url)), 'www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true });
writeFileSync(join(www, 'index.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>pleko 360</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F4F6F3;color:#14302F;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px}p{max-width:20em}button{font:inherit;margin-top:16px;padding:12px 24px;border:0;border-radius:12px;background:#006565;color:#fff}</style></head>
<body><div><p>pleko 360 cannot be reached right now. Check the internet, then try again.</p><button onclick="location.href='https://360.pleko.es/'">Try again</button></div></body></html>\n`);
console.log('www/ is ready.');
