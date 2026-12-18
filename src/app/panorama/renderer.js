import fragmentSource from './shaders/pano.frag?raw';
import vertexSource from './shaders/pano.vert?raw';

const DEG = Math.PI / 180;
const MAX_DPR = 2;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader failed');
  return shader;
}

function program(gl) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
  return prog;
}

function fitTexture(image, max) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (width <= max && height <= max) return image;
  const scale = max / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function createRenderer(canvas) {
  const options = { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false };
  const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (!gl) return null;
  const prog = program(gl);
  gl.useProgram(prog);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(prog, 'aPosition');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {};
  ['uTexture', 'uYaw', 'uPitch', 'uTanHalf', 'uAspect', 'uSpan', 'uWrap', 'uBackground'].forEach((name) => {
    uniforms[name] = gl.getUniformLocation(prog, name);
  });

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.uniform1i(uniforms.uTexture, 0);
  const maxSize = Math.min(8192, gl.getParameter(gl.MAX_TEXTURE_SIZE));

  let span = { h: 360, v: 180 };
  let wrap = true;
  let background = [0.04, 0.04, 0.05];

  function resize() {
    const ratio = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
  }

  return {
    maxSize,
    setImage(image, nextSpan, nextWrap) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fitTexture(image, maxSize));
      span = nextSpan;
      wrap = nextWrap;
    },
    setBackground(rgb) {
      background = rgb;
    },
    render({ yaw, pitch, fov }) {
      resize();
      const aspect = canvas.width / canvas.height;
      gl.uniform1f(uniforms.uYaw, yaw * DEG);
      gl.uniform1f(uniforms.uPitch, pitch * DEG);
      gl.uniform1f(uniforms.uTanHalf, Math.tan((fov * DEG) / 2));
      gl.uniform1f(uniforms.uAspect, aspect);
      gl.uniform2f(uniforms.uSpan, span.h * DEG, span.v * DEG);
      gl.uniform1f(uniforms.uWrap, wrap ? 1 : 0);
      gl.uniform3f(uniforms.uBackground, background[0], background[1], background[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
