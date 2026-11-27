import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SUN_DIRECTION } from '../scene/Lighting';

interface AtmosphereProps {
  radius: number;
  scale: number;
  color: string;
  intensity: number;
  segments: number;
  hasAurora?: boolean;
  motionEffects?: boolean;
}

export function Atmosphere({
  radius,
  scale,
  color,
  intensity,
  segments,
  hasAurora = false,
  motionEffects = true,
}: AtmosphereProps) {
  const haloMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: intensity },
          uSunDir: { value: SUN_DIRECTION.clone() },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorldNormal;
          varying vec3 vWorldPosition;

          void main() {
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPosition = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uIntensity;
          uniform vec3 uSunDir;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPosition;

          void main() {
            vec3 viewDir = normalize(cameraPosition - vWorldPosition);
            // BackSide normals point outward; limb glow peaks where normal is near perpendicular to view
            float rim = pow(clamp(0.68 - dot(-vWorldNormal, viewDir), 0.0, 1.0), 3.4);
            float sunScatter = smoothstep(-0.35, 0.75, dot(vWorldNormal, normalize(uSunDir)));
            float glow = rim * (0.28 + 0.92 * sunScatter) * uIntensity;
            gl_FragColor = vec4(uColor * glow, clamp(glow, 0.0, 0.85));
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [color, intensity],
  );

  const auroraMaterial = useMemo(() => {
    if (!hasAurora) return null;
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#67DDF5') },
        uColorB: { value: new THREE.Color('#A69BFF') },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.x * 26.0 + uTime * 0.9) * 0.5 + 0.5;
          float wave2 = sin(vUv.x * 14.0 - uTime * 0.55) * 0.5 + 0.5;
          float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float curtain = pow(wave * 0.65 + wave2 * 0.35, 2.0) * vert;
          vec3 col = mix(uColorA, uColorB, vUv.y * 0.8 + wave2 * 0.2);
          gl_FragColor = vec4(col * 1.4, curtain * 0.58);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
  }, [hasAurora]);

  useEffect(() => {
    return () => {
      haloMaterial.dispose();
      auroraMaterial?.dispose();
    };
  }, [haloMaterial, auroraMaterial]);

  useFrame((state) => {
    if (auroraMaterial && motionEffects) {
      auroraMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group>
      <mesh scale={scale}>
        <sphereGeometry args={[radius, Math.max(24, segments), Math.max(16, Math.floor(segments * 0.65))]} />
        <primitive object={haloMaterial} attach="material" />
      </mesh>
      {auroraMaterial && (
        <>
          <mesh position={[0, radius * 0.84, 0]}>
            <cylinderGeometry args={[radius * 0.38, radius * 0.54, radius * 0.32, 48, 1, true]} />
            <primitive object={auroraMaterial} attach="material" />
          </mesh>
          <mesh position={[0, -radius * 0.84, 0]} rotation={[Math.PI, 0, 0]}>
            <cylinderGeometry args={[radius * 0.36, radius * 0.52, radius * 0.28, 48, 1, true]} />
            <primitive object={auroraMaterial} attach="material" />
          </mesh>
        </>
      )}
    </group>
  );
}
