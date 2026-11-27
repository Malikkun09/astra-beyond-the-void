import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../core/GameConfig';
import type { GraphicsPresetConfig, GraphicsQuality } from '../core/GameConfig';

export class PerformanceManager {
  private frameTimes: number[] = [];
  private maxSamples = 45;

  recordFrameDelta(deltaSeconds: number): number {
    if (deltaSeconds <= 0 || !Number.isFinite(deltaSeconds)) return 60;
    this.frameTimes.push(deltaSeconds);
    if (this.frameTimes.length > this.maxSamples) {
      this.frameTimes.shift();
    }
    const avg = this.frameTimes.reduce((acc, v) => acc + v, 0) / this.frameTimes.length;
    return Math.round(Math.min(240, 1 / Math.max(avg, 0.001)));
  }

  getPresetConfig(quality: GraphicsQuality): GraphicsPresetConfig {
    return GRAPHICS_PRESETS[quality];
  }

  /**
   * Detects CPU software WebGL rasterizers (SwiftShader, llvmpipe, Microsoft Basic Render Driver)
   * so first-time sessions automatically favor the low preset for responsive frame rates.
   */
  isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
    try {
      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = String(
        debugExt ? gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      );
      return /swiftshader|llvmpipe|software|basic render driver/i.test(renderer);
    } catch {
      return false;
    }
  }

  /**
   * Traverses an Object3D subtree and disposes GPU geometries, materials, and textures cleanly.
   */
  disposeObject3D(root: THREE.Object3D): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of materials) {
          for (const value of Object.values(mat)) {
            if (value && typeof value === 'object' && 'isTexture' in value && typeof (value as THREE.Texture).dispose === 'function') {
              (value as THREE.Texture).dispose();
            }
          }
          mat.dispose();
        }
      }
    });
  }
}

export const performanceManager = new PerformanceManager();
