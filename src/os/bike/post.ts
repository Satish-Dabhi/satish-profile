/**
 * Everything done to the picture after the scene is drawn: contact shading, volumetric light, haze,
 * depth of field, bloom and film response. One small chain instead of a stack of generic passes.
 */
import * as THREE from "three";

const VERT = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const DEPTH = `
uniform sampler2D tDepth; uniform float near, far; uniform mat4 invProj;
float viewZ(vec2 p){ float d = textureLod(tDepth, p, 0.).x; return (near*far)/(far - d*(far-near)); }
vec3 viewPos(vec2 p, float z){ vec4 c = invProj*vec4(p*2.-1., 1., 1.); vec3 r = c.xyz/c.w; return r*(z/-r.z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }`;

/** Crevices and contact points get less light. */
const AO = `varying vec2 v; uniform vec2 px; ${DEPTH}
void main(){
  float z = viewZ(v); if (z > 70.) { gl_FragColor = vec4(1.); return; }
  vec3 p = viewPos(v, z), n = normalize(cross(dFdx(p), dFdy(p)));
  float a = ign(gl_FragCoord.xy)*6.283, rad = min(.75/z*.9, .12), o = 0.;
  for (int i = 0; i < 11; i++) {
    float f = (float(i)+.5)/11.; vec2 u = v + vec2(cos(a), sin(a)*px.y/px.x)*rad*f; a += 2.39996;
    vec3 q = viewPos(u, viewZ(u)) - p; float d2 = dot(q, q);
    o += max(0., dot(q, n) - .02 - z*.0012)/(d2 + .05)*step(d2, 2.2);
  }
  gl_FragColor = vec4(vec3(clamp(1. - o*.17*(1.-z/70.), 0., 1.)), 1.);
}`;

/** Marches from every pixel towards the sun and adds up the sky it can see: shafts between buildings. */
const RAYS = `varying vec2 v; uniform sampler2D tColor, tDepth; uniform vec3 sun; uniform float aspect;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
void main(){
  vec2 s = (sun.xy - v)/26.*.92, p = v + s*ign(gl_FragCoord.xy); vec3 c = vec3(0.); float w = 1.;
  for (int i = 0; i < 26; i++) {
    float sky = step(.99999, texture2D(tDepth, p).x);
    vec2 q = p - sun.xy; q.x *= aspect;
    c += min(texture2D(tColor, p).rgb, vec3(3.))*sky*exp(-dot(q, q)*7.)*w; w *= .955; p += s;
  }
  gl_FragColor = vec4(c/26.*sun.z, 1.);
}`;

const BRIGHT = `varying vec2 v; uniform sampler2D tColor; uniform vec2 px;
void main(){ vec3 c = vec3(0.); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) c += min(texture2D(tColor, v + (vec2(x, y)*2.-1.)*px).rgb, vec3(9.));
  c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*smoothstep(1.1, 2.6, l), 1.); }`;
const BLUR = `varying vec2 v; uniform sampler2D tColor; uniform vec2 dir;
void main(){ vec3 c = texture2D(tColor, v).rgb*.16; float w[5]; w[0]=.15; w[1]=.115; w[2]=.08; w[3]=.05; w[4]=.025;
  for (int i = 0; i < 5; i++) { vec2 o = dir*(float(i)*2.+1.5); c += (texture2D(tColor, v+o).rgb + texture2D(tColor, v-o).rgb)*w[i]; }
  gl_FragColor = vec4(c, 1.); }`;

const FINAL = `varying vec2 v; uniform sampler2D tColor, tBloom, tRays, tAO; ${DEPTH}
uniform vec2 px; uniform float focus, aperture, maxBlur, density, expo, rush, time, useAO; uniform vec3 fogCol, sunFog, sunDir;
float coc(float z){ return clamp(abs(1./focus - 1./z)*aperture*(z < focus ? .2 : 1.), 0., 1.)*maxBlur; }
vec3 pic(vec2 p){ return min(textureLod(tColor, p, 0.).rgb, vec3(12.)); }
vec3 film(vec3 x){ x *= expo; x = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;
  x = (x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x, 0., 1.); }
void main(){
  float z = viewZ(v), c0 = coc(z); vec2 mid = v - .5;
  vec3 col = pic(v); float tot = 1., a = ign(gl_FragCoord.xy)*6.283, r = 1.6;
  if (rush > .01) { vec2 o = mid*dot(mid, mid)*rush*.016; col.r = pic(v+o).r; col.b = pic(v-o).b; }
  #if TAPS > 0
  for (int i = 0; i < TAPS; i++) {
    if (r > maxBlur) break;
    vec2 t = v + vec2(cos(a), sin(a))*px*r; float sz = viewZ(t), sc = coc(sz);
    if (sz > z) sc = clamp(sc, 0., c0*2.);
    col += mix(col/tot, pic(t), smoothstep(r-.9, r+.9, sc)); tot += 1.; a += 2.39996; r += 1.9/r*maxBlur*.115;
  }
  col /= tot;
  #endif
  if (useAO > .5) { float ao = 0.; for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) ao += texture2D(tAO, v + (vec2(x, y)*2.-1.)*px*1.5).r; col *= mix(vec3(.10,.08,.12), vec3(1.), ao*.25); }
  if (z < far*.98) {
    vec3 p = viewPos(v, z); float d = length(p), f = 1. - exp(-pow(d*density, 1.35));
    col = mix(col, mix(fogCol, sunFog, pow(max(dot(p/d, sunDir), 0.), 5.)), f);
  }
  col += texture2D(tRays, v).rgb + texture2D(tBloom, v).rgb*.55;
  col *= 1. - dot(mid, mid)*(.62 + rush*.3);
  col = film(col);
  col = mix(vec3(dot(col, vec3(.2126,.7152,.0722))), col, 1.1);
  col = mix(col*12.92, 1.055*pow(col, vec3(1./2.4)) - .055, step(.0031308, col));
  gl_FragColor = vec4(col + (ign(gl_FragCoord.xy + time*61.) - .5)*.022, 1.);
}`;

export type Quality = 0 | 1 | 2;

export function createPost(renderer: THREE.WebGLRenderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
    scene = new THREE.Scene().add(quad),
    depthU = { tDepth: { value: null }, near: { value: 0.1 }, far: { value: 1 }, invProj: { value: new THREE.Matrix4() } },
    v2 = () => ({ value: new THREE.Vector2() }),
    tex = () => ({ value: null as THREE.Texture | null }),
    mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines = {}) =>
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
  const ao = mat(AO, { ...depthU, px: v2() }),
    rays = mat(RAYS, { tColor: tex(), tDepth: depthU.tDepth, sun: { value: new THREE.Vector3() }, aspect: { value: 1 } }),
    bright = mat(BRIGHT, { tColor: tex(), px: v2() }),
    blur = mat(BLUR, { tColor: tex(), dir: v2() }),
    final = mat(
      FINAL,
      {
        ...depthU, tColor: tex(), tBloom: tex(), tRays: tex(), tAO: tex(), px: v2(),
        focus: { value: 5 }, aperture: { value: 1 }, maxBlur: { value: 8 }, density: { value: 0.004 }, expo: { value: 1 },
        rush: { value: 0 }, time: { value: 0 }, useAO: { value: 1 },
        fogCol: { value: new THREE.Color() }, sunFog: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() },
      },
      { TAPS: 30 },
    );
  const target = (type: THREE.TextureDataType = THREE.HalfFloatType) =>
    new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false });
  let main: THREE.WebGLRenderTarget | null = null,
    quality: Quality = 2,
    W = 4,
    H = 4;
  const aoT = target(THREE.UnsignedByteType),
    rayT = target(),
    b1 = target(),
    b2 = target();
  const pass = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(scene, cam);
  };
  function build() {
    main?.depthTexture?.dispose();
    main?.dispose();
    main = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: quality === 2 ? 4 : quality === 1 ? 2 : 0 });
    main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    const half = [W >> 1, H >> 1] as const,
      q = [Math.max(2, W >> 2), Math.max(2, H >> 2)] as const;
    aoT.setSize(...half);
    [rayT, b1, b2].forEach((t) => t.setSize(...q));
    ao.uniforms.px.value.set(1 / half[0], 1 / half[1]);
    bright.uniforms.px.value.set(1 / W, 1 / H);
    final.uniforms.px.value.set(1 / W, 1 / H);
    final.uniforms.maxBlur.value = Math.max(3, H / 95);
    final.uniforms.useAO.value = quality > 0 ? 1 : 0;
    final.defines.TAPS = [10, 18, 30][quality];
    final.needsUpdate = true;
  }
  return {
    look: final.uniforms,
    size(w: number, h: number, q: Quality) {
      if (main && w === W && h === H && q === quality) return;
      W = w;
      H = h;
      quality = q;
      build();
    },
    /** `sun` is the sun's place on screen (0 to 1) and how strong its shafts are. */
    render(world: THREE.Scene, camera: THREE.PerspectiveCamera, sun: THREE.Vector3) {
      renderer.setRenderTarget(main);
      renderer.render(world, camera);
      depthU.tDepth.value = main!.depthTexture as never;
      depthU.near.value = camera.near;
      depthU.far.value = camera.far;
      depthU.invProj.value.copy(camera.projectionMatrixInverse);
      if (quality > 0) pass(ao, aoT);
      rays.uniforms.tColor.value = bright.uniforms.tColor.value = main!.texture;
      rays.uniforms.sun.value.copy(sun);
      rays.uniforms.aspect.value = W / H;
      pass(rays, rayT);
      pass(bright, b1);
      blur.uniforms.tColor.value = b1.texture;
      blur.uniforms.dir.value.set(4 / W, 0);
      pass(blur, b2);
      blur.uniforms.tColor.value = b2.texture;
      blur.uniforms.dir.value.set(0, 4 / H);
      pass(blur, b1);
      const u = final.uniforms;
      u.tColor.value = main!.texture;
      u.tBloom.value = b1.texture;
      u.tRays.value = rayT.texture;
      u.tAO.value = aoT.texture;
      pass(final, null);
    },
    dispose() {
      main?.depthTexture?.dispose();
      [main, aoT, rayT, b1, b2].forEach((t) => t?.dispose());
      [ao, rays, bright, blur, final].forEach((m) => m.dispose());
      quad.geometry.dispose();
    },
  };
}
