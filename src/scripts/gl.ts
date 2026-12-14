// Motor de imagem: um quadrado na tela e um shader que revela, decompõe e examina os quadros.

const VERT = `#version 300 es
in vec2 p;
out vec2 vUv;
void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uA, uB;
uniform vec2 uRes, uSizeA, uSizeB, uMouse;
uniform float uMix, uTime, uLens, uStage, uZoomA, uZoomB;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.03) * .3 + noise(p * 4.01) * .15; }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }

vec2 cover(vec2 uv, vec2 img, float zoom){
  float rc = uRes.x / uRes.y, ri = img.x / img.y;
  vec2 s = rc > ri ? vec2(1., ri / rc) : vec2(rc / ri, 1.);
  return (uv - .5) * s / zoom + .5;
}

// Desenho de composição: contornos, valores achatados e regra dos terços.
vec3 drawing(sampler2D t, vec2 uv, vec2 size){
  vec2 px = 1.6 / size;
  float l = lum(textureLod(t, uv - vec2(px.x, 0.), 1.).rgb), r = lum(textureLod(t, uv + vec2(px.x, 0.), 1.).rgb);
  float d = lum(textureLod(t, uv - vec2(0., px.y), 1.).rgb), u = lum(textureLod(t, uv + vec2(0., px.y), 1.).rgb);
  float edge = clamp(length(vec2(r - l, u - d)) * 9., 0., 1.);
  float flatv = floor(lum(textureLod(t, uv, 2.).rgb) * 4.) / 4.;
  vec3 col = vec3(.93, .90, .85) * (.07 + flatv * .26 + edge * .7);
  vec2 g = abs(fract(vUv * 3. + .5) - .5) * uRes / 3.;
  float grid = (1. - step(1., min(g.x, g.y))) * step(.08, vUv.x) * step(vUv.x, .92);
  return mix(col, vec3(1., .35, .18), grid * .55);
}

void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.);
  float g = hash(floor(gl_FragCoord.xy / 2.) + floor(uTime * 20.) * 7.13);
  vec3 col;

  if (uStage < 0.) {
    vec2 par = (uMouse - .5) * .007;
    vec2 uvA = cover(vUv, uSizeA, uZoomA) + par;
    col = texture(uA, uvA).rgb;
    if (uMix > 0.) {
      float n = fbm(vUv * asp * 2.6);
      float reveal = smoothstep(n * .55, n * .55 + .45, uMix);
      float left = 1. - uMix;
      vec2 uvB = cover(vUv, uSizeB, uZoomB) + par;
      uvB += (vec2(fbm(vUv * 9.), fbm(vUv * 9. + 7.)) - .5) * left * .07;
      vec3 b = texture(uB, uvB, left * 6.).rgb;
      b = mix(b, vec3(g) * (.25 + lum(b)), left * left * .8);
      col = mix(col, b, reveal);
    }
    float d = distance(vUv * asp, uMouse * asp);
    float radius = .19 * uLens;
    if (uLens > .01) {
      float inside = smoothstep(radius, radius - .004, d);
      col = mix(col, drawing(uA, uvA, uSizeA), inside);
      col = mix(col, vec3(1., .35, .18), smoothstep(.0028, 0., abs(d - radius)) * uLens);
    }
    col += (g - .5) * .05;
  } else {
    float s = uStage;
    vec2 uv = cover(vUv, uSizeA, 1.02 + smoothstep(2.6, 4., s) * .09);
    float n = fbm(vUv * asp * 3.);
    col = vec3(.035, .031, .028) + g * .14;
    float toDrawing = smoothstep(n * .5, n * .5 + .5, clamp((s - .55) / .75, 0., 1.));
    col = mix(col, drawing(uA, uv, uSizeA), toDrawing);
    float toLight = smoothstep(n * .5, n * .5 + .5, clamp((s - 1.7) / .75, 0., 1.));
    vec3 values = vec3(lum(texture(uA, uv, 4.5).rgb)) * vec3(1.06, 1., .93);
    col = mix(col, values, toLight);
    float toFrame = smoothstep(n * .5, n * .5 + .5, clamp((s - 2.7) / .75, 0., 1.));
    col = mix(col, texture(uA, uv).rgb, toFrame);
    col += (g - .5) * mix(.09, .045, toFrame);
  }
  o = vec4(col, 1.);
}`;

export type Tex = { tex: WebGLTexture; w: number; h: number };

export function createStage(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const U = {
    res: u('uRes'), sizeA: u('uSizeA'), sizeB: u('uSizeB'), mouse: u('uMouse'), mix: u('uMix'),
    time: u('uTime'), lens: u('uLens'), stage: u('uStage'), zoomA: u('uZoomA'), zoomB: u('uZoomB'),
  };
  gl.uniform1i(u('uA'), 0);
  gl.uniform1i(u('uB'), 1);

  let dead = false;

  return {
    load(url: string): Promise<Tex> {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          if (dead) return;
          const tex = gl.createTexture()!;
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
          resolve({ tex, w: img.naturalWidth, h: img.naturalHeight });
        };
        img.onerror = reject;
        img.src = url;
      });
    },
    draw(s: {
      a: Tex; b?: Tex | undefined; mix?: number; time: number; mouse?: [number, number];
      lens?: number; stage?: number; zoomA?: number; zoomB?: number;
    }) {
      if (dead) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      const b = s.b ?? s.a;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, s.a.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b.tex);
      gl.uniform2f(U.res, w, h);
      gl.uniform2f(U.sizeA, s.a.w, s.a.h);
      gl.uniform2f(U.sizeB, b.w, b.h);
      gl.uniform2f(U.mouse, ...(s.mouse ?? [0.5, 0.5]));
      gl.uniform1f(U.mix, s.mix ?? 0);
      gl.uniform1f(U.time, s.time % 100);
      gl.uniform1f(U.lens, s.lens ?? 0);
      gl.uniform1f(U.stage, s.stage ?? -1);
      gl.uniform1f(U.zoomA, s.zoomA ?? 1.02);
      gl.uniform1f(U.zoomB, s.zoomB ?? 1.02);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.classList.add('ready');
    },
    destroy() {
      dead = true;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
