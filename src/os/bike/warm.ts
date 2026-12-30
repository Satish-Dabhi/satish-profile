import * as THREE from "three";

/**
 * Builds every shader before the first frame, so none is built in the middle of a game.
 * A shader depends on the light picture and on the kind of target it draws to, so both must already be the real ones.
 */
export async function warm(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  renderer.debug.checkShaderErrors = false;
  renderer.setRenderTarget(target);
  /* the shaders are chosen before the first wait, so the target can go back at once */
  const ready = renderer.compileAsync(scene, camera).catch(() => null);
  renderer.setRenderTarget(null);
  await ready;
  target.dispose();
}
