import { readFileSync, writeFileSync } from 'fs';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const SKY_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/objects/Sky.js';

async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Failed to fetch ${url}: ${r.status}`);
  return r.text();
}

const threeSrc = await fetchText(THREE_URL);
const skySrc = await fetchText(SKY_URL);
const threeB64 = Buffer.from(threeSrc, 'utf8').toString('base64');
const skyB64 = Buffer.from(skySrc, 'utf8').toString('base64');

const files = ['src/chat.js', 'src/city.js', 'src/npc.js', 'src/player.js', 'src/traffic.js', 'src/main.js'];
let body = '';
for (const f of files) {
  body +=
    readFileSync(f, 'utf8')
      .split('\n')
      .filter(line => !/^import /.test(line))
      .map(line => line.replace(/^export /, ''))
      .join('\n') + '\n';
}

const loader = `
let THREE;
let Sky;
{
  const threeUri = 'data:text/javascript;base64,' + document.getElementById('three-b64').textContent.trim();
  try {
    THREE = await import(threeUri);
    const skyCode = atob(document.getElementById('sky-b64').textContent.trim())
      .replace(/(['"])three\\1/, "'" + threeUri + "'");
    Sky = (await import(URL.createObjectURL(new Blob([skyCode], { type: 'text/javascript' })))).Sky;
  } catch (embeddedError) {
    const sources = [
      ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/objects/Sky.js'],
      ['https://unpkg.com/three@0.160.0/build/three.module.js', 'https://unpkg.com/three@0.160.0/examples/jsm/objects/Sky.js'],
      ['https://esm.sh/three@0.160.0', 'https://esm.sh/three@0.160.0/examples/jsm/objects/Sky']
    ];
    let lastError = embeddedError;
    for (const [threeUrl, skyUrl] of sources) {
      try {
        THREE = await import(threeUrl);
        ({ Sky } = await import(skyUrl));
        break;
      } catch (e) {
        lastError = e;
      }
    }
    if (!THREE) {
      window.__bootError('Could not start the 3D engine. (' + (lastError && lastError.message ? lastError.message : 'unknown') + ')');
      throw lastError;
    }
  }
}
`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Life Sim — City Proof of Concept</title>
  <style>
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #000; }
    canvas { display: block; cursor: crosshair; }
    #boot {
      position: fixed; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; text-align: center;
      font-family: system-ui, sans-serif; color: #cfd6de; font-size: 18px;
      background: #000; z-index: 50; padding: 24px;
    }
    #boot small { color: #6c7682; margin-top: 10px; font-size: 13px; }
  </style>
  <script>
    window.__bootError = function (msg) {
      var b = document.getElementById('boot');
      if (b) {
        b.innerHTML = '<div><b style="color:#ff706b">The game could not start</b><br><small style="color:#aab3bd; font-size:13px">' +
          String(msg).replace(/[<>]/g, '') + '</small></div>';
      }
    };
    window.addEventListener('error', function (e) {
      if (document.getElementById('boot')) window.__bootError(String((e && e.message) || e));
    }, true);
    window.addEventListener('unhandledrejection', function (e) {
      if (document.getElementById('boot')) window.__bootError(String((e && e.reason && e.reason.message) || e.reason));
    });
  <\/script>
</head>
<body>
  <div id="boot">Loading the city…</div>
  <script type="text/plain" id="three-b64">${threeB64}</script>
  <script type="text/plain" id="sky-b64">${skyB64}</script>
  <script type="module">
(async () => {
${loader}
${body}
document.getElementById('boot').remove();
})().catch(function (e) {
  window.__bootError(String((e && e.message) || e));
});
  </` + `script>
</body>
</html>
`;

writeFileSync('index.html', html);
console.log('index.html written,', html.length, 'bytes (fully self-contained, works offline)');
