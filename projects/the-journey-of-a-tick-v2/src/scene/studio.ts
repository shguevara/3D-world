import * as THREE from 'three';

/**
 * Original procedural photo studio. The lights belong to the viewer, not to the watch:
 * moving the camera reads as turning the object under fixed softboxes, so metal stays
 * legible from the dial side, the movement side and every angle between.
 *
 * +z is behind the viewer. Flat parts facing the viewer mirror that region, polished
 * 45-degree chamfers mirror the ring at z = 0, so both are lit with care.
 */
const STUDIO = /* glsl */ `
varying vec3 vP;
// Softbox on the sphere: brightest near its middle, easing off to the frame like a real diffuser.
float box(vec3 d, vec3 at, float roll, vec2 half_, float soft) {
  vec3 c = normalize(at);
  vec3 r = normalize(cross(abs(c.y) > 0.95 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), c));
  vec3 u = cross(c, r);
  float f = dot(d, c);
  if (f <= 0.05) return 0.0;
  vec2 p = vec2(dot(d, r), dot(d, u)) / f;
  p = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * p;
  vec2 q = abs(p) / half_;
  vec2 e = 1.0 - smoothstep(vec2(1.0 - soft), vec2(1.0), q);
  return e.x * e.y * (1.0 - 0.42 * dot(q, q) * 0.5);
}
void main() {
  vec3 d = normalize(vP);
  float up = d.y * 0.5 + 0.5;
  float behind = smoothstep(-0.25, 1.0, d.z);
  // Dark room, lighter behind the viewer and towards the ceiling.
  vec3 c = mix(vec3(0.016, 0.018, 0.023), vec3(0.11, 0.113, 0.121), behind * (0.25 + 0.75 * up));
  c += vec3(0.085, 0.045, 0.02) * smoothstep(0.1, 1.0, -d.x) * (1.0 - 0.4 * up);
  // Large graded card behind the viewer: light from upper left to lower right.
  float card = box(d, vec3(-0.6, 1.1, 4.0), 0.12, vec2(1.15, 0.95), 0.75);
  float grade = smoothstep(-0.55, 0.75, dot(d.xy, normalize(vec2(-0.55, 0.83))));
  // Broad soft bands in the card, so that flat metal shows light sweeping across it as it turns.
  float bands = 0.66 + 0.34 * sin(dot(d.xy, vec2(0.86, -0.51)) * 11.0 + 0.9);
  c += vec3(1.0, 0.965, 0.915) * card * mix(0.07, 1.4, grade) * bands;
  // Key softbox, above left.
  c += vec3(1.0, 0.925, 0.82) * 8.6 * box(d, vec3(-4.5, 7.5, 6.5), 0.22, vec2(0.36, 0.22), 0.3);
  // Lamp on the left, with a narrow hot core. Draws the warm edge on bezel, lugs and bridges.
  c += vec3(1.0, 0.56, 0.24) * 9.0 * box(d, vec3(-9.0, 1.2, -0.5), 0.05, vec2(0.2, 0.95), 0.6);
  c += vec3(1.0, 0.66, 0.36) * 22.0 * box(d, vec3(-9.0, 1.8, -1.4), 0.05, vec2(0.05, 0.6), 0.5);
  // The same lamp seen higher up: one warm glint on every round polished edge.
  c += vec3(1.0, 0.64, 0.32) * 34.0 * box(d, vec3(-7.6, 5.4, -1.6), 0.6, vec2(0.11, 0.09), 0.6);
  // Dim walls beside and behind the watch, so that steep bevels never mirror a black void.
  c += vec3(0.30, 0.205, 0.135) * box(d, vec3(-7.5, 0.5, -5.5), 0.0, vec2(0.7, 1.3), 0.9);
  c += vec3(0.135, 0.145, 0.165) * box(d, vec3(7.5, 1.0, -5.5), 0.0, vec2(0.7, 1.3), 0.9);
  // Pale ceiling and warm table between the softboxes, for sloping brushed parts such as the lugs.
  float front = smoothstep(-0.4, 0.4, d.z);
  c += vec3(0.62, 0.595, 0.56) * smoothstep(0.5, 0.95, d.y) * front;
  c += vec3(0.40, 0.29, 0.205) * smoothstep(0.5, 0.95, -d.y) * front;
  // Window on the right: cool, softer.
  c += vec3(0.66, 0.81, 1.0) * 2.3 * box(d, vec3(9.0, 2.2, 0.3), -0.05, vec2(0.15, 0.85), 0.6);
  c += vec3(0.62, 0.79, 1.0) * 7.0 * box(d, vec3(9.0, 3.0, -1.8), -0.05, vec2(0.035, 0.5), 0.5);
  // Overhead strip for top edges, low warm bounce from the table for bottom edges.
  c += vec3(1.0, 0.98, 0.95) * 5.4 * box(d, vec3(-0.5, 9.5, -1.4), 0.0, vec2(0.95, 0.12), 0.55);
  c += vec3(1.0, 0.62, 0.34) * 1.25 * box(d, vec3(-1.5, -8.5, 1.6), 0.0, vec2(1.0, 0.3), 0.8);
  // Small catchlight, so that curved polished parts carry one crisp point.
  c += vec3(1.0, 0.97, 0.92) * 15.0 * box(d, vec3(3.4, 6.2, 6.8), 0.0, vec2(0.05, 0.05), 0.5);
  gl_FragColor = vec4(c, 1.0);
}`;

export function buildEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const geometry = new THREE.SphereGeometry(20, 48, 24);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    toneMapped: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: STUDIO,
  });
  scene.add(new THREE.Mesh(geometry, material));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.006, 0.1, 40, { size: 512 });
  pmrem.dispose();
  geometry.dispose();
  material.dispose();
  return target.texture;
}

/**
 * Colour grade, applied while each material is drawn, so it needs no extra pass.
 * A filmic curve that mostly keeps hue: bright blued steel stays blue and bright brass stays
 * warm instead of bleaching to white. Shadows lean cool, highlights lean warm.
 */
export function installGrade(): void {
  const chunk = THREE.ShaderChunk as unknown as Record<string, string>;
  const stock = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  const source = chunk.tonemapping_pars_fragment!;
  if (!source.includes(stock)) return;
  chunk.tonemapping_pars_fragment = source.replace(
    stock,
    /* glsl */ `
vec3 gradeCurve( vec3 x ) { return clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 ); }
vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  float peak = max( max( color.r, color.g ), max( color.b, 1e-4 ) );
  vec3 kept = color * ( gradeCurve( vec3( peak ) ).x / peak );
  vec3 c = mix( kept, gradeCurve( color ), 0.42 );
  float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  return clamp( c * mix( vec3( 0.93, 0.985, 1.09 ), vec3( 1.015, 1.0, 0.972 ), smoothstep( 0.0, 0.62, l ) ), 0.0, 1.0 );
}`,
  );
}
