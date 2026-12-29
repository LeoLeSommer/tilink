export const VERTEX_SHADER = `
precision highp float;
attribute vec2 aUV;

uniform vec2 uCssSize;
uniform vec2 uOrigin;
uniform vec2 uMeshSize;
uniform float uSpan;
uniform float uScroll;
uniform float uRot;
uniform float uTime;

uniform float uAmp1;
uniform float uFreq1;
uniform float uSpeed1;
uniform float uAmp2;
uniform float uFreq2;
uniform float uSpeed2;
uniform float uPhase;

varying vec2 vUV;
varying float vLight;
varying float vFade;

void main() {
  float u = aUV.x;
  float L = uMeshSize.x;
  float H = uMeshSize.y;
  float s = (u - 0.5) * L;

  float p1 = uFreq1 * 6.28318530718 * (u - 0.5) - uTime * uSpeed1 + uPhase;
  float p2 = uFreq2 * 6.28318530718 * (u - 0.5) + uTime * uSpeed2 + uPhase * 1.73;
  float env = 0.9 + 0.2 * cos((u - 0.5) * 3.14159265);

  float y = (uAmp1 * sin(p1) + uAmp2 * sin(p2)) * env;
  float rawSlope = (uAmp1 * uFreq1 * 6.28318530718 * cos(p1) + uAmp2 * uFreq2 * 6.28318530718 * cos(p2)) * env / L;
  float sl = clamp(rawSlope * 1.7, -2.2, 2.2);
  float ex = exp(2.0 * sl);
  float dydx = 0.54 * ((ex - 1.0) / (ex + 1.0));

  vec2 T = normalize(vec2(1.0, dydx));
  vec2 N = vec2(-T.y, T.x);
  vec2 local = vec2(s, y) + N * ((aUV.y - 0.5) * H);

  float c = cos(uRot);
  float sn = sin(uRot);
  vec2 rp = vec2(local.x * c - local.y * sn, local.x * sn + local.y * c);
  vec2 posPx = uOrigin + rp;

  vec2 clip = vec2((posPx.x / uCssSize.x) * 2.0 - 1.0, 1.0 - (posPx.y / uCssSize.y) * 2.0);
  vUV = vec2(u * uSpan + uScroll, aUV.y);
  vLight = 0.88 + 0.12 * cos(p1 - p2 * 0.5);
  vFade = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.92, 1.0, u));
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER = `
precision mediump float;
varying vec2 vUV;
varying float vLight;
varying float vFade;
uniform sampler2D uTex;
uniform float uOpacity;

void main() {
  vec4 c = texture2D(uTex, vUV);
  float alphaK = uOpacity * vFade;
  gl_FragColor = vec4(c.rgb * vLight * alphaK, c.a * alphaK);
}
`;
