// Latar 3D di Beranda: hasil render ruang medis digeser per piksel menurut peta kedalamannya,
// jadi benda dekat bergerak lebih jauh daripada benda jauh. Tanpa WebGL, gambar diam di CSS tetap tampil.
const ROOM_IMAGE = 'Assets/gnosia/ruang-medis.webp';
const ROOM_DEPTH = 'Assets/gnosia/ruang-medis-jarak.webp';
const ROOM_MAX_PIXEL_RATIO = 1.5;

const ROOM_VERTEX = `
attribute vec2 corner;
varying vec2 screen;
void main() { screen = corner * 0.5 + 0.5; gl_Position = vec4(corner, 0.0, 1.0); }`;

const ROOM_FRAGMENT = `
precision highp float;
varying vec2 screen;
uniform sampler2D picture, depth;
uniform vec2 view, look, cover;
uniform float time;

float near(vec2 at) { return texture2D(depth, at).r; }
float random(vec2 at) { return fract(sin(dot(at, vec2(127.1, 311.7))) * 43758.5453); }

// Debu melayang di beberapa jarak
float dust(vec2 at, float size, float distance) {
  vec2 grid = at * size + look * distance * size + vec2(time * 0.02, -time * 0.035) * distance * 3.0;
  vec2 cell = floor(grid);
  vec2 spot = vec2(random(cell), random(cell + 7.0)) * 0.6 + 0.2;
  float twinkle = 0.5 + 0.5 * sin(time * 0.8 + random(cell + 3.0) * 6.28);
  return smoothstep(0.045, 0.0, length(fract(grid) - spot)) * step(0.72, random(cell + 11.0)) * twinkle;
}

void main() {
  // cover: bagian gambar yang terlihat, seperti background-size: cover, dengan sedikit cadangan tepi
  vec2 at = (screen - 0.5) * cover * 0.93 + vec2(0.5, 0.53);
  const float steps = 28.0;
  float layer = 1.0;
  vec2 shifted = at;
  vec2 before = at;
  for (float i = 0.0; i < steps; i++) {
    before = shifted;
    shifted = at + look * (layer - 0.22);
    if (near(shifted) >= layer) break;
    layer -= 1.0 / steps;
  }
  // Haluskan di antara dua langkah terakhir
  for (int i = 0; i < 4; i++) {
    vec2 middle = (before + shifted) * 0.5;
    float expected = dot(middle - at, look) / max(dot(look, look), 0.0000001) + 0.22;
    if (near(middle) >= expected) shifted = middle; else before = middle;
  }
  vec3 color = texture2D(picture, shifted).rgb;
  vec2 square = at * vec2(view.x / view.y * cover.y / cover.x, 1.0);
  color += vec3(0.75, 1.0, 1.0) * (dust(square, 9.0, 1.0) * 0.5 + dust(square, 17.0, 0.55) * 0.35);
  gl_FragColor = vec4(color, 1.0);
}`;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Gambar gagal dimuat: ${src}`));
    image.src = src;
  });
}

function roomProgram(gl) {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, ROOM_VERTEX], [gl.FRAGMENT_SHADER, ROOM_FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Shader latar gagal disiapkan');
  gl.useProgram(program);
  return program;
}

function roomTexture(gl, program, name, unit, image) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program, name), unit);
}

async function startRoom(scene) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl || calm.matches || navigator.connection?.saveData) return;

  const [picture, depth] = await Promise.all([loadImage(ROOM_IMAGE), loadImage(ROOM_DEPTH)]);
  const program = roomProgram(gl);
  const uniform = name => gl.getUniformLocation(program, name);
  const [view, look, cover, time] = ['view', 'look', 'cover', 'time'].map(uniform);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  roomTexture(gl, program, 'picture', 0, picture);
  roomTexture(gl, program, 'depth', 1, depth);

  canvas.className = 'room';
  canvas.setAttribute('aria-hidden', 'true');
  scene.prepend(canvas);

  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let visible = true;
  let frame = null;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, ROOM_MAX_PIXEL_RATIO);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const shape = (canvas.width / canvas.height) / (picture.width / picture.height);
    gl.uniform2f(cover, Math.min(shape, 1), Math.min(1 / shape, 1));
    gl.uniform2f(view, canvas.width, canvas.height);
  }

  function draw(ms) {
    frame = null;
    // Kamera selalu sedikit melayang, supaya kedalamannya terasa juga di HP yang tidak punya kursor
    const goalX = target.x + Math.sin(ms / 3600) * 0.45;
    const goalY = target.y + Math.cos(ms / 4700) * 0.3;
    now.x += (goalX - now.x) * 0.05;
    now.y += (goalY - now.y) * 0.05;
    gl.uniform2f(look, now.x * 0.03, -now.y * 0.024);
    gl.uniform1f(time, ms / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    scene.style.setProperty('--look-x', now.x.toFixed(3));
    scene.style.setProperty('--look-y', now.y.toFixed(3));
    play();
  }

  function play() {
    if (!frame && visible && !document.hidden && !calm.matches) frame = requestAnimationFrame(draw);
  }

  scene.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    target.x = (event.clientX / window.innerWidth - 0.5) * 2;
    target.y = (event.clientY / window.innerHeight - 0.5) * 2;
  });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play(); }).observe(scene);
  document.addEventListener('visibilitychange', play);
  calm.addEventListener('change', play);
  canvas.addEventListener('webglcontextlost', () => canvas.remove());
  resize();
  play();
}
