import { CRACK_SEED_COUNT } from "./params";

export const VERTEX_SHADER = `attribute vec2 p;
void main() {
  gl_Position = vec4(p, 0., 1.);
}`;

export const FRAGMENT_SHADER = `precision highp float;
uniform vec2 uRes;
uniform vec2 uViewport;
uniform float uTime;
uniform float uPeriod;
uniform float uRadius;
uniform float uTrail;
uniform vec2 uTile;
uniform vec2 uFineOffset;
uniform float uGlow;
uniform float uExposure;
uniform float uRevealFloor;
uniform vec2 uOpacity;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec4 uSeeds[${CRACK_SEED_COUNT}];
uniform sampler2D uCoarse;
uniform sampler2D uFine;

vec2 tiled(vec2 px, float tile, vec2 offset, vec2 drift, float breath) {
  vec2 center = uViewport * .5;
  vec2 p = center + (px - center) * breath - offset;
  p += vec2(
    sin(px.y * .011 + uTime * .12),
    cos(px.x * .009 - uTime * .1)
  ) * 1.1;
  return fract(p / tile + drift);
}

float frontCover(float front, float dist, float trail) {
  float after = (front - dist) / trail;
  float rise = smoothstep(0., .14, after);
  float fall = 1. - smoothstep(.38, 1., after);
  return rise * fall;
}

float frontEdge(float front, float dist, float trail) {
  float after = (front - dist) / trail;
  float rise = smoothstep(0., .06, after);
  float fall = 1. - smoothstep(.06, .22, after);
  return rise * fall;
}

void main() {
  vec2 uv = vec2(
    gl_FragCoord.x / uRes.x,
    1. - gl_FragCoord.y / uRes.y
  );
  vec2 cssPx = uv * uViewport;
  float aspect = uViewport.x / max(uViewport.y, 1.);

  vec2 coarseDrift = vec2(
    sin(uTime * .031) * .0055,
    cos(uTime * .026) * .004
  );
  vec2 fineDrift = vec2(
    cos(uTime * .027) * .0045,
    sin(uTime * .033) * .0035
  );
  float coarseBreath = 1. + sin(uTime * .021) * .012;
  float fineBreath = 1. + sin(uTime * .017 + 1.9) * .018;

  vec2 coarseUv = tiled(
    cssPx,
    uTile.x,
    vec2(0.),
    coarseDrift,
    coarseBreath
  );
  vec2 fineUv = tiled(
    cssPx,
    uTile.y,
    uFineOffset,
    fineDrift,
    fineBreath
  );

  vec2 coarseMask = texture2D(uCoarse, coarseUv).rg;
  vec2 fineMask = texture2D(uFine, fineUv).rg;

  float inkReveal = 0.;
  float accentReveal = 0.;
  float inkEdge = 0.;
  float accentEdge = 0.;

  for (int index = 0; index < ${CRACK_SEED_COUNT}; index++) {
    vec4 seed = uSeeds[index];
    float dist = length((uv - seed.xy) * vec2(aspect, 1.));
    float inkPeriod = uPeriod * (.82 + .3 * seed.x);
    float accentPeriod = inkPeriod * .84;
    float inkFront = fract(uTime / inkPeriod + seed.z) * uRadius;
    float accentFront = fract(
      uTime / accentPeriod + seed.z * .57 + .33
    ) * uRadius;

    inkReveal = max(
      inkReveal,
      frontCover(inkFront, dist, uTrail) * seed.w
    );
    inkEdge = max(
      inkEdge,
      frontEdge(inkFront, dist, uTrail) * seed.w
    );
    accentReveal = max(
      accentReveal,
      frontCover(accentFront, dist, uTrail) * seed.w
    );
    accentEdge = max(
      accentEdge,
      frontEdge(accentFront, dist, uTrail) * seed.w
    );
  }

  float pulse = .94 + .07 * sin(uTime * .21) + .04 * sin(uTime * .13 + 1.4);
  float field = .88 + .12 * (
    .5 + .5 * sin(uv.x * 6.3 + uTime * .09) *
    sin(uv.y * 4.7 - uTime * .06)
  );
  float intensity = pulse * field * uExposure;
  float revealRange = 1. - uRevealFloor;

  float inkCore = coarseMask.r * uOpacity.x * (uRevealFloor + revealRange * inkReveal) * intensity;
  float inkHalo = coarseMask.g * uOpacity.x * uGlow * (.22 + .78 * inkEdge) * intensity;
  float inkAlpha = clamp(inkCore + inkHalo, 0., 1.);

  float accentCore = fineMask.r * uOpacity.y * (uRevealFloor + revealRange * accentReveal) * intensity;
  float accentHalo = fineMask.g * uOpacity.y * uGlow * (.2 + .8 * accentEdge) * intensity * .85;
  float accentAlpha = clamp(accentCore + accentHalo, 0., 1.);

  vec3 premul = uInk * inkAlpha + uAccent * accentAlpha * (1. - inkAlpha);
  float alpha = inkAlpha + accentAlpha * (1. - inkAlpha);
  gl_FragColor = vec4(premul, alpha);
}`;
