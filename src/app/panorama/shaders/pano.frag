precision highp float;

uniform sampler2D uTexture;
uniform float uYaw;
uniform float uPitch;
uniform float uTanHalf;
uniform float uAspect;
uniform vec2 uSpan;
uniform float uWrap;
uniform vec3 uBackground;

varying vec2 vNdc;

const float PI = 3.141592653589793;

void main() {
  vec3 d = normalize(vec3(vNdc.x * uTanHalf * uAspect, vNdc.y * uTanHalf, -1.0));
  float cp = cos(uPitch);
  float sp = sin(uPitch);
  d = vec3(d.x, d.y * cp - d.z * sp, d.y * sp + d.z * cp);
  float cy = cos(uYaw);
  float sy = sin(uYaw);
  d = vec3(d.x * cy - d.z * sy, d.y, d.x * sy + d.z * cy);
  float lon = atan(d.x, -d.z);
  float lat = asin(clamp(d.y, -1.0, 1.0));
  float u = 0.5 + lon / uSpan.x;
  float v = 0.5 - lat / uSpan.y;
  if (uWrap > 0.5) {
    u = fract(u);
  } else if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) {
    gl_FragColor = vec4(uBackground, 1.0);
    return;
  }
  v = clamp(v, 0.0, 1.0);
  gl_FragColor = vec4(texture2D(uTexture, vec2(u, v)).rgb, 1.0);
}
