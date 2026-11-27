import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export const SUN_DIRECTION = new THREE.Vector3(0.68, 0.38, 0.62).normalize();
export const SUN_POSITION: [number, number, number] = [1100, 620, 1000];

export function Lighting() {
  const coronaMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uCoreColor: { value: new THREE.Color('#FFF7E6') },
          uGlowColor: { value: new THREE.Color('#FFBE69') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uCoreColor;
          uniform vec3 uGlowColor;
          varying vec2 vUv;
          void main() {
            float d = length(vUv - 0.5) * 2.0;
            float core = smoothstep(0.32, 0.0, d);
            float halo = pow(max(0.0, 1.0 - d), 3.2);
            vec3 col = mix(uGlowColor, uCoreColor, core) * (halo * 1.1 + core * 1.8);
            float alpha = clamp(halo + core, 0.0, 1.0);
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      coronaMaterial.dispose();
    };
  }, [coronaMaterial]);

  return (
    <group name="space-lighting">
      {/* Distant primary star illumination */}
      <directionalLight position={[420, 240, 380]} intensity={2.9} color="#FFF3E0" />
      {/* Subtle deep-space nebula rim light */}
      <directionalLight position={[-320, -140, -420]} intensity={0.65} color="#4B8CFF" />
      {/* Low hemisphere bounce to reveal dark-side silhouettes without losing contrast */}
      <hemisphereLight args={['#67DDF5', '#091525', 0.42]} />
      <ambientLight intensity={0.18} color="#10243B" />

      {/* Visible distant sun sprite */}
      <mesh position={SUN_POSITION}>
        <sphereGeometry args={[34, 24, 24]} />
        <meshBasicMaterial color="#FFF7E6" toneMapped={false} />
      </mesh>
      <sprite position={SUN_POSITION} scale={[290, 290, 1]}>
        <primitive object={coronaMaterial} attach="material" />
      </sprite>
    </group>
  );
}
