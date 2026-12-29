import type { ThemeMode } from "@/themes/themeTypes";

import {
  POT_H,
  POT_W,
  ribbonOpacity,
  ribbonPose,
  SEGMENTS,
  type RibbonSpec,
} from "../params";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shaders";

const UNIFORM_NAMES = [
  "uCssSize",
  "uOrigin",
  "uMeshSize",
  "uSpan",
  "uScroll",
  "uRot",
  "uTime",
  "uAmp1",
  "uFreq1",
  "uSpeed1",
  "uAmp2",
  "uFreq2",
  "uSpeed2",
  "uPhase",
  "uTex",
  "uOpacity",
] as const;

type UniformName = (typeof UNIFORM_NAMES)[number];

type AnisotropicExtension = {
  MAX_TEXTURE_MAX_ANISOTROPY_EXT: number;
  TEXTURE_MAX_ANISOTROPY_EXT: number;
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
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  let fs: WebGLShader | null = null;
  let program: WebGLProgram | null = null;

  try {
    fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    program = gl.createProgram();

    if (!program) {
      throw new Error("Unable to allocate a program");
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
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
    gl.deleteShader(vs);

    if (fs) {
      gl.deleteShader(fs);
    }
  }
}

export class NocturneRenderer {
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly vbo: WebGLBuffer;
  private readonly aUV: number;
  private readonly vertexCount: number;
  private readonly uniforms = new Map<
    UniformName,
    WebGLUniformLocation | null
  >();
  private readonly textures = new Map<string, WebGLTexture>();
  private readonly anisoExt: AnisotropicExtension | null;

  private cssWidth = 1;
  private cssHeight = 1;
  private viewportWidth = 1;
  private viewportHeight = 1;
  private disposed = false;

  constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    this.program = createProgram(gl);

    const buffer = gl.createBuffer();

    if (!buffer) {
      gl.deleteProgram(this.program);
      throw new Error("Unable to allocate a vertex buffer");
    }

    this.vbo = buffer;
    this.vertexCount = (SEGMENTS + 1) * 2;

    const verts: number[] = [];

    for (let i = 0; i <= SEGMENTS; i++) {
      const u = i / SEGMENTS;
      verts.push(u, 0, u, 1);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

    this.aUV = gl.getAttribLocation(this.program, "aUV");

    for (const name of UNIFORM_NAMES) {
      this.uniforms.set(name, gl.getUniformLocation(this.program, name));
    }

    // Premultiplied alpha pipeline: matches context premultipliedAlpha: true and
    // canvas pixels uploaded with UNPACK_PREMULTIPLY_ALPHA_WEBGL = true.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    this.anisoExt =
      (gl.getExtension(
        "EXT_texture_filter_anisotropic",
      ) as AnisotropicExtension | null) ??
      (gl.getExtension(
        "WEBKIT_EXT_texture_filter_anisotropic",
      ) as AnisotropicExtension | null);
  }

  private uniform(name: UniformName): WebGLUniformLocation | null {
    return this.uniforms.get(name) ?? null;
  }

  uploadTexture(key: string, source: HTMLCanvasElement): void {
    if (this.disposed || this.textures.has(key)) {
      return;
    }

    const gl = this.gl;
    const tex = gl.createTexture();

    if (!tex) {
      throw new Error("Unable to allocate a WebGL texture");
    }

    gl.bindTexture(gl.TEXTURE_2D, tex);
    // 1024x256 power-of-two -> REPEAT on S and full mipmaps are legal in WebGL1.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);

    if (this.anisoExt) {
      const maxA = Number(
        gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT),
      );

      if (Number.isFinite(maxA) && maxA > 0) {
        gl.texParameterf(
          gl.TEXTURE_2D,
          this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(8, maxA),
        );
      }
    }

    this.textures.set(key, tex);
  }

  setViewport(
    pixelWidth: number,
    pixelHeight: number,
    cssWidth: number,
    cssHeight: number,
  ): void {
    this.viewportWidth = Math.max(1, Math.round(pixelWidth));
    this.viewportHeight = Math.max(1, Math.round(pixelHeight));
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
  }

  draw(timeSec: number, specs: readonly RibbonSpec[], mode: ThemeMode): void {
    if (this.disposed) {
      return;
    }

    const gl = this.gl;

    gl.viewport(0, 0, this.viewportWidth, this.viewportHeight);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);

    if (this.aUV >= 0) {
      gl.enableVertexAttribArray(this.aUV);
      gl.vertexAttribPointer(this.aUV, 2, gl.FLOAT, false, 8, 0);
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);

    for (const spec of specs) {
      const tex = this.textures.get(`${spec.id}:${mode}`);

      if (!tex) {
        continue;
      }

      const pose = ribbonPose(spec, timeSec, this.cssWidth, this.cssHeight);

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(this.uniform("uTex"), 0);
      gl.uniform2f(this.uniform("uCssSize"), this.cssWidth, this.cssHeight);
      gl.uniform2f(this.uniform("uOrigin"), pose.originX, pose.originY);
      gl.uniform2f(
        this.uniform("uMeshSize"),
        POT_W * spec.uSpan * spec.scale,
        POT_H * spec.scale,
      );
      gl.uniform1f(this.uniform("uSpan"), spec.uSpan);
      gl.uniform1f(
        this.uniform("uScroll"),
        (spec.seed % 11) * 0.137 + timeSec * spec.flowRate,
      );
      gl.uniform1f(this.uniform("uRot"), pose.rot);
      gl.uniform1f(this.uniform("uTime"), timeSec);
      gl.uniform1f(this.uniform("uAmp1"), spec.amp1 * spec.scale);
      gl.uniform1f(this.uniform("uFreq1"), spec.freq1);
      gl.uniform1f(this.uniform("uSpeed1"), spec.speed1);
      gl.uniform1f(this.uniform("uAmp2"), spec.amp2 * spec.scale);
      gl.uniform1f(this.uniform("uFreq2"), spec.freq2);
      gl.uniform1f(this.uniform("uSpeed2"), spec.speed2);
      gl.uniform1f(this.uniform("uPhase"), (spec.seed % 17) * 0.37);
      gl.uniform1f(this.uniform("uOpacity"), ribbonOpacity(spec, mode));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.vertexCount);
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    try {
      for (const tex of this.textures.values()) {
        this.gl.deleteTexture(tex);
      }

      this.textures.clear();
      this.gl.deleteBuffer(this.vbo);
      this.gl.deleteProgram(this.program);
      this.uniforms.clear();

      const loseContext = this.gl.getExtension("WEBGL_lose_context") as {
        loseContext: () => void;
      } | null;

      loseContext?.loseContext();
    } catch {
      // Context may already be lost; GPU resources are released by the browser.
    }
  }
}
