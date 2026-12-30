import type { GbcFxKind } from '../shared/constants.js';

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Wallpaper-Engine-style 2.5D Living Anime Wallpaper Fragment Shader:
 * - Aspect-correct object-cover UV framing with subtle breathing camera zoom
 * - Smooth 3D mouse depth parallax (foreground character shifts more than background sky)
 * - Localized organic wind/hair/cloth sway displacement & gentle character breathing
 * - Scene-specific living optical effects directly on the artwork pixels:
 *   0=stage (5-beam live stage pulse + bass thump haze),
 *   1=embers (warm rooftop floor lamp flicker + hair/strap wind wave),
 *   2=rain (real wet-brick water reflection ripples along bottom + rain sheen),
 *   3=rhythm (emerald cymbal rim shimmer + drumbeat breath),
 *   4=synth (magenta stage beam sweep + crisp chromatic bloom),
 *   5=warmdust (warm tungsten cinema breathe + coat breeze)
 */
const FRAG_SRC = `
precision mediump float;
uniform sampler2D u_tex;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_img;
uniform vec2 u_mouse;
uniform float u_mode;
uniform float u_strength;
varying vec2 v_uv;

vec2 coverUv(vec2 uv, vec2 res, vec2 img) {
  float screenRatio = res.x / max(1.0, res.y);
  float imgRatio = img.x / max(1.0, img.y);
  vec2 scale = vec2(1.0);
  if (screenRatio > imgRatio) {
    scale.y = imgRatio / screenRatio;
  } else {
    scale.x = screenRatio / imgRatio;
  }
  return (uv - 0.5) * scale + 0.5;
}

void main() {
  float t = u_time;
  float st = u_strength;

  // Base aspect-correct cover UV with subtle breathing zoom (keeps edges cleanly inside 0..1)
  vec2 baseUv = coverUv(v_uv, u_res, u_img);
  float zoom = 1.045 + 0.012 * sin(t * 0.42);
  vec2 uv = (baseUv - 0.5) / zoom + 0.5;

  // Pseudo-depth mask: right/lower-center character area sits closer to camera than left night sky
  float charMask = (u_mode < 0.5)
    ? smoothstep(0.20, 0.65, uv.y)
    : smoothstep(0.36, 0.72, uv.x) * smoothstep(0.06, 0.28, uv.y);

  // 2.5D depth parallax from smooth mouse position
  float depth = mix(0.005, 0.017, charMask);
  uv += u_mouse * depth * st;

  // 1) Organic character torso breathing (gentle vertical expansion on character region)
  float breath = sin(t * 1.55) * 0.0032 * st * charMask * smoothstep(0.18, 0.55, uv.y) * (1.0 - smoothstep(0.75, 0.96, uv.y));
  uv.y -= breath;

  // 2) Flowing hair & jacket wind ripple wave across the character silhouette
  float hairZone = charMask * smoothstep(0.08, 0.25, uv.y) * (1.0 - smoothstep(0.58, 0.88, uv.y));
  float windX = (
    sin(uv.y * 19.0 - t * 2.6 + uv.x * 7.0) * 0.0024 +
    cos(uv.y * 31.0 - t * 3.8) * 0.0011
  ) * hairZone * st;
  float windY = sin(uv.x * 16.0 - t * 2.1) * 0.0012 * hairZone * st;
  uv += vec2(windX, windY);

  // 3) Mode-specific real optical pixel motion
  vec3 lightTint = vec3(0.0);

  if (u_mode > 1.5 && u_mode < 2.5) {
    // Momoka (rain): live wet-brick puddle reflection distortion along lower 34%
    float wet = smoothstep(0.64, 0.92, uv.y);
    float ripple = sin(uv.y * 78.0 - t * 4.2 + sin(uv.x * 22.0 + t * 1.7)) * 0.0036 * wet * st;
    uv.x += ripple;
    uv.y += cos(uv.x * 38.0 + t * 3.1) * 0.0012 * wet * st;
    // Cool cobalt streetlight reflection glint pulsing on wet bricks
    float glint = pow(max(0.0, sin(uv.x * 26.0 - t * 1.8) * cos(uv.y * 40.0 + t * 2.3)), 4.0) * wet;
    lightTint += vec3(0.22, 0.52, 1.0) * glint * 0.16 * st;
  } else if (u_mode > 0.5 && u_mode < 1.5) {
    // Nina (embers): warm floor-lamp tungsten flicker radiating on her & rooftop
    float lampDist = length((uv - vec2(0.58, 0.44)) * vec2(1.4, 1.0));
    float flicker = 0.5 + 0.5 * sin(t * 5.2) * cos(t * 2.7 + 0.6);
    float lampGlow = exp(-lampDist * 3.6) * (0.09 + 0.06 * flicker) * st;
    lightTint += vec3(1.0, 0.62, 0.25) * lampGlow;
    // Crimson edge pulse
    lightTint += vec3(0.95, 0.18, 0.30) * (0.04 + 0.03 * sin(t * 2.1)) * charMask * st;
  } else if (u_mode < 0.5) {
    // Togenashi (stage): 5-member rhythmic spotlight wash across the band
    float beat = pow(0.5 + 0.5 * sin(t * 3.2), 3.0);
    float sweep = 0.5 + 0.5 * sin(uv.x * 9.0 - t * 1.1);
    vec3 beamCol = mix(vec3(0.95, 0.24, 0.34), vec3(0.25, 0.56, 1.0), sweep);
    lightTint += beamCol * (0.045 + 0.045 * beat) * smoothstep(0.9, 0.1, uv.y) * st;
  } else if (u_mode > 2.5 && u_mode < 3.5) {
    // Subaru (rhythm): emerald stage shimmer on cymbals & long black hair
    float beat = pow(0.5 + 0.5 * sin(t * 3.8), 4.0);
    lightTint += vec3(0.18, 0.90, 0.58) * beat * 0.08 * charMask * st;
  } else if (u_mode > 3.5 && u_mode < 4.5) {
    // Tomo (synth): diagonal magenta/violet stage sweep across keyboard
    float beam = exp(-pow((uv.x * 1.1 - uv.y * 0.45 - 0.55 - 0.08 * sin(t * 0.9)) * 6.5, 2.0));
    lightTint += vec3(0.95, 0.30, 0.68) * beam * 0.13 * st;
  } else {
    // Rupa (warmdust): warm late-night amber tungsten glow breathing
    float glow = exp(-length((uv - vec2(0.84, 0.24)) * vec2(1.2, 1.0)) * 2.5);
    lightTint += vec3(1.0, 0.72, 0.28) * glow * (0.08 + 0.05 * sin(t * 1.4)) * st;
  }

  vec2 clampedUv = clamp(uv, vec2(0.002), vec2(0.998));
  vec4 texCol = texture2D(u_tex, clampedUv);
  vec3 finalCol = min(vec3(1.0), texCol.rgb + lightTint);
  gl_FragColor = vec4(finalCol, texCol.a);
}
`;

const FX_TO_MODE: Record<GbcFxKind, number> = {
  stage: 0,
  embers: 1,
  rain: 2,
  rhythm: 3,
  synth: 4,
  warmdust: 5,
};

export class WebGlLivingWallpaper {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly texture: WebGLTexture;
  private readonly uTime: WebGLUniformLocation | null;
  private readonly uRes: WebGLUniformLocation | null;
  private readonly uImg: WebGLUniformLocation | null;
  private readonly uMouse: WebGLUniformLocation | null;
  private readonly uMode: WebGLUniformLocation | null;
  private readonly uStrength: WebGLUniformLocation | null;

  private imgWidth = 1600;
  private imgHeight = 900;
  private hasTexture = false;
  private modeValue = 0;
  private strength = 1.0;
  private targetMouseX = 0;
  private targetMouseY = 0;
  private mouseX = 0;
  private mouseY = 0;
  private currentSrc = '';
  private disposed = false;

  static tryCreate(canvas: HTMLCanvasElement): WebGlLivingWallpaper | null {
    try {
      const gl =
        canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, preserveDrawingBuffer: false }) ??
        (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
      if (!gl) return null;
      return new WebGlLivingWallpaper(canvas, gl);
    } catch {
      return null;
    }
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.canvas = canvas;
    this.gl = gl;

    const vs = this.compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    if (!prog) throw new Error('WebGL createProgram failed');
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'WebGL link failed');
    }
    this.program = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    if (!tex) throw new Error('WebGL createTexture failed');
    this.texture = tex;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.uTime = gl.getUniformLocation(prog, 'u_time');
    this.uRes = gl.getUniformLocation(prog, 'u_res');
    this.uImg = gl.getUniformLocation(prog, 'u_img');
    this.uMouse = gl.getUniformLocation(prog, 'u_mouse');
    this.uMode = gl.getUniformLocation(prog, 'u_mode');
    this.uStrength = gl.getUniformLocation(prog, 'u_strength');
  }

  private compile(type: number, src: string): WebGLShader {
    const shader = this.gl.createShader(type);
    if (!shader) throw new Error('WebGL createShader failed');
    this.gl.shaderSource(shader, src);
    this.gl.compileShader(shader);
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      throw new Error(this.gl.getShaderInfoLog(shader) || 'WebGL compile failed');
    }
    return shader;
  }

  setMode(fx: GbcFxKind, strength: number): void {
    this.modeValue = FX_TO_MODE[fx] ?? 0;
    this.strength = strength;
  }

  setPointer(normX: number, normY: number): void {
    this.targetMouseX = Math.max(-1, Math.min(1, normX));
    this.targetMouseY = Math.max(-1, Math.min(1, normY));
  }

  loadImage(src: string, onReady?: () => void, onError?: () => void): void {
    if (this.currentSrc === src && this.hasTexture) {
      onReady?.();
      return;
    }
    this.currentSrc = src;
    this.hasTexture = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.disposed || this.currentSrc !== src) return;
      try {
        this.imgWidth = img.naturalWidth || 1600;
        this.imgHeight = img.naturalHeight || 900;
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.gl.texImage2D(
          this.gl.TEXTURE_2D,
          0,
          this.gl.RGBA,
          this.gl.RGBA,
          this.gl.UNSIGNED_BYTE,
          img,
        );
        this.hasTexture = true;
        onReady?.();
      } catch {
        // Fallback safely to crisp <img> if cross-origin/GPU upload fails.
        this.hasTexture = false;
        onError?.();
      }
    };
    img.onerror = () => {
      if (this.disposed || this.currentSrc !== src) return;
      this.hasTexture = false;
      onError?.();
    };
    img.src = src;
  }

  resize(width: number, height: number, dpr: number): void {
    const cw = Math.max(1, Math.round(width * dpr));
    const ch = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.gl.viewport(0, 0, cw, ch);
  }

  render(timeSec: number): boolean {
    if (this.disposed || !this.hasTexture) return false;
    // Smooth spring-lerp mouse parallax
    this.mouseX += (this.targetMouseX - this.mouseX) * 0.06;
    this.mouseY += (this.targetMouseY - this.mouseY) * 0.06;

    const gl = this.gl;
    gl.useProgram(this.program);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    if (this.uTime) gl.uniform1f(this.uTime, timeSec);
    if (this.uRes) gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);
    if (this.uImg) gl.uniform2f(this.uImg, this.imgWidth, this.imgHeight);
    if (this.uMouse) gl.uniform2f(this.uMouse, this.mouseX, this.mouseY);
    if (this.uMode) gl.uniform1f(this.uMode, this.modeValue);
    if (this.uStrength) gl.uniform1f(this.uStrength, this.strength);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.hasTexture = false;
    try {
      this.gl.deleteTexture(this.texture);
      this.gl.deleteProgram(this.program);
    } catch {
      // Ignore context loss errors on teardown.
    }
  }
}
