import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PlanetDefinition } from '../../data/planets';
import { SUN_DIRECTION } from '../scene/Lighting';
import { Atmosphere } from './Atmosphere';
import { getPlanetTextures } from './PlanetTextures';

interface PlanetProps {
  planet: PlanetDefinition;
  segments: number;
  motionEffects: boolean;
}

export function Planet({ planet, segments, motionEffects }: PlanetProps) {
  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  const moonRefs = useRef<Array<THREE.Mesh | null>>([]);

  const textures = useMemo(
    () => getPlanetTextures(planet.archetype),
    [planet.archetype],
  );

  const ringMaterial = useMemo(() => {
    if (!planet.hasRings) return null;
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uInner: { value: planet.ringInnerRadius ?? 95 },
        uOuter: { value: planet.ringOuterRadius ?? 160 },
        uPlanetPos: { value: new THREE.Vector3(...planet.position) },
        uPlanetRadius: { value: planet.radius },
        uSunDir: { value: SUN_DIRECTION.clone() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uInner;
        uniform float uOuter;
        uniform vec3 uPlanetPos;
        uniform float uPlanetRadius;
        uniform vec3 uSunDir;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;

        void main() {
          float dist = length(vLocalPos.xy);
          float t = clamp((dist - uInner) / max(1.0, uOuter - uInner), 0.0, 1.0);
          float edgeFade = smoothstep(0.0, 0.07, t) * smoothstep(1.0, 0.90, t);

          float bands = sin(t * 78.0) * 0.5 + 0.5;
          float broad = sin(t * 17.0 + 0.8) * 0.5 + 0.5;
          float gap = 1.0 - smoothstep(0.56, 0.59, t) * (1.0 - smoothstep(0.64, 0.68, t)) * 0.85;

          vec3 innerCol = vec3(0.86, 0.72, 0.52);
          vec3 outerCol = vec3(0.58, 0.55, 0.66);
          vec3 col = mix(innerCol, outerCol, t) * (0.72 + bands * 0.22 + broad * 0.16);

          vec3 rel = vWorldPos - uPlanetPos;
          vec3 sun = normalize(uSunDir);
          float proj = dot(rel, sun);
          float shadow = 1.0;
          if (proj < 0.0) {
            float perp = length(rel - sun * proj);
            shadow = smoothstep(uPlanetRadius * 0.92, uPlanetRadius * 1.06, perp);
          }

          float alpha = edgeFade * gap * (0.48 + broad * 0.26);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (0.2 + 0.88 * shadow), alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
  }, [planet.hasRings, planet.position, planet.radius, planet.ringInnerRadius, planet.ringOuterRadius]);

  useEffect(() => {
    return () => {
      ringMaterial?.dispose();
    };
  }, [ringMaterial]);

  useFrame((state, delta) => {
    if (!motionEffects) return;
    const t = state.clock.elapsedTime;
    if (surfaceRef.current) {
      surfaceRef.current.rotation.y += planet.rotationSpeed * delta;
    }
    if (cloudRef.current) {
      cloudRef.current.rotation.y += (planet.cloudSpeed ?? 0.03) * delta;
    }
    if (planet.moons) {
      for (let i = 0; i < planet.moons.length; i++) {
        const moon = planet.moons[i];
        const mesh = moonRefs.current[i];
        if (!mesh) continue;
        const angle = t * moon.orbitSpeed + moon.orbitOffset;
        mesh.position.set(
          Math.cos(angle) * moon.orbitRadius,
          Math.sin(angle) * moon.orbitRadius * Math.sin(moon.orbitInclination),
          Math.sin(angle) * moon.orbitRadius * Math.cos(moon.orbitInclination),
        );
        mesh.rotation.y += delta * 0.2;
      }
    }
  });

  const heightSegments = Math.max(20, Math.floor(segments * 0.68));
  const emissiveIntensity =
    planet.archetype === 'vesper' ? 1.55 : planet.archetype === 'nyx' ? 1.3 : 0.45;

  return (
    <group name={`planet-${planet.id}`} position={planet.position}>
      <group rotation={[0, 0, planet.axialTilt]}>
        {/* Baked procedural PBR planet surface */}
        <mesh ref={surfaceRef}>
          <sphereGeometry args={[planet.radius, segments, heightSegments]} />
          <meshStandardMaterial
            map={textures.map}
            emissiveMap={textures.emissiveMap}
            emissive={textures.emissiveMap ? '#FFFFFF' : '#000000'}
            emissiveIntensity={textures.emissiveMap ? emissiveIntensity : 0}
            roughnessMap={textures.roughnessMap}
            roughness={textures.roughnessMap ? 1.0 : 0.82}
            metalness={planet.archetype === 'borealis' ? 0.12 : 0.04}
          />
        </mesh>

        {/* Independent rotating cloud layer */}
        {planet.hasClouds && textures.cloudMap && (
          <mesh ref={cloudRef}>
            <sphereGeometry args={[planet.radius * 1.018, segments, heightSegments]} />
            <meshStandardMaterial
              map={textures.cloudMap}
              transparent
              depthWrite={false}
              roughness={0.92}
              metalness={0}
            />
          </mesh>
        )}

        {/* Fresnel atmosphere + optional polar auroras */}
        <Atmosphere
          radius={planet.radius}
          scale={planet.atmosphereScale}
          color={planet.atmosphereColor}
          intensity={planet.atmosphereIntensity}
          segments={segments}
          hasAurora={planet.hasAurora}
          motionEffects={motionEffects}
        />
      </group>

      {/* Planetary Ring System */}
      {ringMaterial && planet.ringInnerRadius && planet.ringOuterRadius && (
        <mesh rotation={planet.ringTilt ?? [Math.PI * 0.45, 0.15, 0.2]}>
          <ringGeometry args={[planet.ringInnerRadius, planet.ringOuterRadius, 80, 1]} />
          <primitive object={ringMaterial} attach="material" />
        </mesh>
      )}

      {/* Orbiting Moons */}
      {planet.moons?.map((moon, idx) => (
        <mesh
          key={moon.id}
          ref={(el) => {
            moonRefs.current[idx] = el;
          }}
          position={[Math.cos(moon.orbitOffset) * moon.orbitRadius, 0, Math.sin(moon.orbitOffset) * moon.orbitRadius]}
        >
          <sphereGeometry args={[moon.radius, 20, 14]} />
          <meshStandardMaterial color={moon.color} roughness={0.86} metalness={0.08} />
        </mesh>
      ))}
    </group>
  );
}
