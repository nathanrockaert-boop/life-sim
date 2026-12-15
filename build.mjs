import { readFileSync, writeFileSync } from 'fs';

const files = ['src/city.js', 'src/npc.js', 'src/player.js', 'src/traffic.js', 'src/main.js'];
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
  const sources = [
    ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/objects/Sky.js'],
    ['https://unpkg.com/three@0.160.0/build/three.module.js', 'https://unpkg.com/three@0.160.0/examples/jsm/objects/Sky.js'],
    ['https://esm.sh/three@0.160.0', 'https://esm.sh/three@0.160.0/examples/jsm/objects/Sky']
  ];
  let lastError = null;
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
    window.__bootError('Could not load the 3D library. Check your internet connection. (' + (lastError && lastError.message ? lastError.message : 'unknown') + ')');
    throw lastError;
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
  <div id="boot">Loading the city…<small>Needs internet the first time. If this takes more than ~20 seconds, an error will appear here.</small></div>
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
console.log('index.html written,', html.length, 'bytes');
