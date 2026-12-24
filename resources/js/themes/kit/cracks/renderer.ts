import type { ThemeMode } from "@/themes/themeTypes";

import type { UnitRgb } from "./colors";
import type { CrackMasks } from "./masks";
import { CRACK_SEED_COUNT, CRACKS_PARAMS } from "./params";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shaders";

const MAX_FRAME_DELTA = 0.1;

const UNIFORMS = [
  "uRes",
  "uViewport",
  "uTime",
  "uPeriod",
  "uRadius",
  "uTrail",
  "uTile",
  "uFineOffset",
  "uGlow",
  "uExposure",
  "uRevealFloor",
  "uOpacity",
  "uInk",
  "uAccent",
  "uSeeds",
  "uCoarse",
  "uFine",
] as const;

type UniformName = (typeof UNIFORMS)[number];

export type CrackAppearance = {
  ink: UnitRgb;
  accent: UnitRgb;
  mode: ThemeMode;
};

export type CracksRendererOptions = {
  appearance: CrackAppearance;
  inkOpacity: number;
  accentOpacity: number;
};

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);

  if (!shader) {
    throw new Error("Unable to allocate a shader");
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? "Shader compilation failed";

    gl.deleteShader(shader);
    throw new Error(log);
  }

  return shader;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  let fragmentShader: WebGLShader | null = null;
  let program: WebGLProgram | null = null;

  try {
    fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    program = gl.createProgram();

    if (!program) {
      throw new Error("Unable to allocate a program");
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "Program link failed");
    }

    return program;
  } catch (error) {
    if (program) {
      gl.deleteProgram(program);
    }

    throw error;
  } finally {
    gl.deleteShader(vertexShader);

    if (fragmentShader) {
      gl.deleteShader(fragmentShader);
    }
  }
}

function clampOpacity(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(1, Math.max(0, value));
}

function createSeedData(): Float32Array {
  const data = new Float32Array(CRACK_SEED_COUNT * 4);

  CRACKS_PARAMS.seeds.forEach((seed, index) => {
    data.set([seed.x, seed.y, seed.phase, seed.strength], index * 4);
  });

  return data;
}

export class CracksRenderer {
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private readonly position: number;
  private readonly coarseTexture: WebGLTexture;
  private readonly fineTexture: WebGLTexture;
  private readonly seedData = createSeedData();
  private readonly locations = new Map<
    UniformName,
    WebGLUniformLocation | null
  >();

  private inkColor: UnitRgb;
  private accentColor: UnitRgb;
  private glow: number;
  private exposure: number;
  private revealFloor: number;
  private readonly inkOpacity: number;
  private readonly accentOpacity: number;
  private time = CRACKS_PARAMS.startTime;
  private viewportWidth = 1;
  private viewportHeight = 1;
  private cssWidth = 1;
  private cssHeight = 1;
  private disposed = false;

  constructor(
    gl: WebGLRenderingContext,
    masks: CrackMasks,
    options: CracksRendererOptions,
  ) {
    this.gl = gl;
    this.inkOpacity = clampOpacity(options.inkOpacity, 0.22);
    this.accentOpacity = clampOpacity(options.accentOpacity, 0.2);
    this.inkColor = options.appearance.ink;
    this.accentColor = options.appearance.accent;
    this.glow = CRACKS_PARAMS.glow[options.appearance.mode];
    this.exposure = CRACKS_PARAMS.exposure[options.appearance.mode];
    this.revealFloor = CRACKS_PARAMS.revealFloor[options.appearance.mode];
    this.program = createProgram(gl);
    this.position = gl.getAttribLocation(this.program, "p");
    const buffer = gl.createBuffer();

    if (!buffer) {
      gl.deleteProgram(this.program);
      throw new Error("Unable to allocate a vertex buffer");
    }

    this.buffer = buffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(this.position);
    gl.vertexAttribPointer(this.position, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    let coarseTexture: WebGLTexture | null = null;
    let fineTexture: WebGLTexture | null = null;

    try {
      coarseTexture = this.createMaskTexture(masks.coarse);
      fineTexture = this.createMaskTexture(masks.fine);
    } catch (error) {
      if (coarseTexture) {
        gl.deleteTexture(coarseTexture);
      }

      if (fineTexture) {
        gl.deleteTexture(fineTexture);
      }

      gl.deleteBuffer(buffer);
      gl.deleteProgram(this.program);
      throw error;
    }

    this.coarseTexture = coarseTexture;
    this.fineTexture = fineTexture;

    gl.useProgram(this.program);
    gl.uniform1i(this.uniform("uCoarse"), 0);
    gl.uniform1i(this.uniform("uFine"), 1);
  }

  private uniform(name: UniformName): WebGLUniformLocation | null {
    if (!this.locations.has(name)) {
      const locationName = name === "uSeeds" ? "uSeeds[0]" : name;

      this.locations.set(
        name,
        this.gl.getUniformLocation(this.program, locationName),
      );
    }

    return this.locations.get(name) ?? null;
  }

  private createMaskTexture(mask: HTMLCanvasElement): WebGLTexture {
    const gl = this.gl;
    const texture = gl.createTexture();

    if (!texture) {
      throw new Error("Unable to allocate a texture");
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);

    return texture;
  }

  setAppearance(appearance: CrackAppearance): void {
    this.inkColor = appearance.ink;
    this.accentColor = appearance.accent;
    this.glow = CRACKS_PARAMS.glow[appearance.mode];
    this.exposure = CRACKS_PARAMS.exposure[appearance.mode];
    this.revealFloor = CRACKS_PARAMS.revealFloor[appearance.mode];
  }

  setViewport(
    width: number,
    height: number,
    cssWidth: number,
    cssHeight: number,
  ): void {
    this.viewportWidth = Math.max(1, Math.round(width));
    this.viewportHeight = Math.max(1, Math.round(height));
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
  }

  renderFrame(dtSeconds: number): void {
    if (this.disposed) {
      return;
    }

    const dt = Math.min(Math.max(dtSeconds, 0), MAX_FRAME_DELTA);

    this.time += dt;
    this.draw();
  }

  private draw(): void {
    const gl = this.gl;
    const u = (name: UniformName) => this.uniform(name);

    gl.viewport(0, 0, this.viewportWidth, this.viewportHeight);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(this.position);
    gl.vertexAttribPointer(this.position, 2, gl.FLOAT, false, 0, 0);

    gl.uniform2f(u("uRes"), this.viewportWidth, this.viewportHeight);
    gl.uniform2f(u("uViewport"), this.cssWidth, this.cssHeight);
    gl.uniform1f(u("uTime"), this.time);
    gl.uniform1f(u("uPeriod"), CRACKS_PARAMS.period);
    gl.uniform1f(u("uRadius"), CRACKS_PARAMS.maxRadius);
    gl.uniform1f(u("uTrail"), CRACKS_PARAMS.trail);
    gl.uniform2f(u("uTile"), CRACKS_PARAMS.coarseTile, CRACKS_PARAMS.fineTile);
    gl.uniform2f(
      u("uFineOffset"),
      CRACKS_PARAMS.fineOffsetX,
      CRACKS_PARAMS.fineOffsetY,
    );
    gl.uniform1f(u("uGlow"), this.glow);
    gl.uniform1f(u("uExposure"), this.exposure);
    gl.uniform1f(u("uRevealFloor"), this.revealFloor);
    gl.uniform2f(u("uOpacity"), this.inkOpacity, this.accentOpacity);
    gl.uniform3f(u("uInk"), ...this.inkColor);
    gl.uniform3f(u("uAccent"), ...this.accentColor);
    gl.uniform4fv(u("uSeeds"), this.seedData);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.coarseTexture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.fineTexture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.gl.deleteTexture(this.coarseTexture);
    this.gl.deleteTexture(this.fineTexture);
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteProgram(this.program);
    this.locations.clear();
  }
}
