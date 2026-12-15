import { readFileSync, writeFileSync } from 'fs';

const files = ['src/city.js', 'src/npc.js', 'src/player.js', 'src/main.js'];
const header = "import * as THREE from 'three';\nimport { Sky } from 'three/addons/objects/Sky.js';\n";
let bundle = header;
for (const f of files) {
  bundle +=
    readFileSync(f, 'utf8')
      .split('\n')
      .filter(line => !/^import /.test(line))
      .join('\n') + '\n';
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Life Sim — City Proof of Concept</title>
  <style>
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #000; }
    canvas { display: block; cursor: crosshair; }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
        "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
      }
    }
  </` + `script>
</head>
<body>
  <script type="module">
${bundle}
  </` + `script>
</body>
</html>
`;

writeFileSync('index.html', html);
console.log('index.html written,', html.length, 'bytes');
