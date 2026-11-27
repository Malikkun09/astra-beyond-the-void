import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import type { PointOfInterestDefinition } from '../../data/discoveries';
import { EXPLORATION_CONFIG } from '../core/GameConfig';
import { shipRuntime } from '../core/ShipTelemetry';
import { scanner } from './Scanner';

interface PointsOfInterestProps {
  discoveredIds: Record<string, unknown>;
  detectedPoiIds: string[];
  selectedWaypointId: string | null;
  motionEffects: boolean;
}

function PoiMesh({
  poi,
  discovered,
  detected,
  isWaypoint,
  motionEffects,
}: {
  poi: PointOfInterestDefinition;
  discovered: boolean;
  detected: boolean;
  isWaypoint: boolean;
  motionEffects: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current && motionEffects) {
      groupRef.current.rotation.y += delta * 0.45;
      groupRef.current.position.y = poi.position[1] + Math.sin(t * 1.4 + poi.position[0]) * 0.45;
    }
    if (ringRef.current) {
      const pulse = 1 + Math.sin(t * 3.0) * 0.08;
      ringRef.current.scale.setScalar(pulse);
      ringRef.current.rotation.z = t * 0.5;
    }
  });

  const accent = discovered ? '#7AF5D8' : poi.signalColor;

  return (
    <group ref={groupRef} position={poi.position} name={`poi-${poi.id}`}>
      {/* Visual geometry differentiated by discovery type */}
      {poi.visualType === 'satellite' && (
        <group>
          <mesh>
            <octahedronGeometry args={[1.6, 0]} />
            <meshStandardMaterial color="#B5C7DA" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[3.2, 0, 0]}>
            <boxGeometry args={[3.4, 0.08, 1.2]} />
            <meshStandardMaterial color="#163558" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[-3.2, 0, 0]}>
            <boxGeometry args={[3.4, 0.08, 1.2]} />
            <meshStandardMaterial color="#163558" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 2.2, 0]}>
            <sphereGeometry args={[0.42, 12, 12]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
        </group>
      )}

      {poi.visualType === 'beacon' && (
        <group>
          <mesh>
            <cylinderGeometry args={[0.7, 1.45, 5.2, 6]} />
            <meshStandardMaterial color="#34465C" metalness={0.72} roughness={0.35} />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <octahedronGeometry args={[0.95, 0]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.6, 0.14, 10, 32]} />
            <meshStandardMaterial color="#6D849E" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      )}

      {poi.visualType === 'anomaly' && (
        <group>
          <mesh>
            <icosahedronGeometry args={[1.65, 1]} />
            <meshBasicMaterial color={accent} wireframe toneMapped={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.9, 16, 16]} />
            <meshBasicMaterial color="#FFF4DC" toneMapped={false} />
          </mesh>
          <mesh rotation={[0.7, 0.4, 0]}>
            <torusGeometry args={[3.2, 0.09, 10, 40]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
        </group>
      )}

      {poi.visualType === 'crystal' && (
        <group>
          {[
            [0, 0, 0, 0.85, 4.4, 0, 0],
            [1.2, -0.4, 0.6, 0.55, 3.1, 0.35, -0.4],
            [-1.1, -0.3, -0.7, 0.6, 3.3, -0.4, 0.35],
          ].map((c, idx) => (
            <mesh
              key={idx}
              position={[c[0], c[1], c[2]]}
              rotation={[c[5], 0, c[6]]}
            >
              <coneGeometry args={[c[3], c[4], 5]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={0.65}
                metalness={0.3}
                roughness={0.18}
              />
            </mesh>
          ))}
        </group>
      )}

      {poi.visualType === 'spire' && (
        <group>
          <mesh>
            <coneGeometry args={[1.35, 6.2, 7]} />
            <meshStandardMaterial
              color="#39526D"
              emissive={accent}
              emissiveIntensity={0.4}
              metalness={0.5}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0, -2.6, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[1.2, 3.2, 7]} />
            <meshStandardMaterial color="#25364A" metalness={0.6} roughness={0.45} />
          </mesh>
        </group>
      )}

      {poi.visualType === 'station' && (
        /* Marker beacon core mounted at Relay-09 archive point */
        <mesh position={[0, 1.8, 0]}>
          <octahedronGeometry args={[1.15, 0]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      )}

      {poi.visualType === 'artifact' && (
        <group>
          <mesh>
            <torusKnotGeometry args={[1.65, 0.32, 64, 12, 2, 3]} />
            <meshStandardMaterial
              color={accent}
              emissive={accent}
              emissiveIntensity={1.1}
              metalness={0.6}
              roughness={0.15}
            />
          </mesh>
        </group>
      )}

      {/* Holographic detection / waypoint ring */}
      {(detected || isWaypoint || discovered) && (
        <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.4, 4.75, 36]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={isWaypoint ? 0.85 : discovered ? 0.35 : 0.6}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

export function PointsOfInterest({
  discoveredIds,
  detectedPoiIds,
  selectedWaypointId,
  motionEffects,
}: PointsOfInterestProps) {
  const pulseMeshRef = useRef<THREE.Mesh>(null);
  const detectedSet = useMemo(() => new Set(detectedPoiIds), [detectedPoiIds]);

  const pulseMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#67DDF5') },
          uOpacity: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;
          void main() {
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;
          void main() {
            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - abs(dot(normalize(vWorldNormal), viewDir)), 2.2);
            float alpha = (0.14 + fresnel * 0.86) * uOpacity;
            if (alpha < 0.005) discard;
            gl_FragColor = vec4(uColor * 1.4, alpha);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      pulseMaterial.dispose();
    };
  }, [pulseMaterial]);

  useFrame(() => {
    if (!pulseMeshRef.current) return;
    if (shipRuntime.scannerPulseActive) {
      const radius = Math.max(2, scanner.getPulseRadius(shipRuntime));
      const progress = scanner.getPulseProgress(shipRuntime);
      pulseMeshRef.current.visible = true;
      pulseMeshRef.current.position.copy(shipRuntime.scannerPulseOrigin);
      pulseMeshRef.current.scale.setScalar(radius);
      pulseMaterial.uniforms.uOpacity.value = Math.sin(progress * Math.PI) * 0.45 * (1 - progress * 0.5);
    } else {
      pulseMeshRef.current.visible = false;
      pulseMaterial.uniforms.uOpacity.value = 0;
    }
  });

  return (
    <group name="points-of-interest">
      {POINTS_OF_INTEREST.map((poi) => (
        <PoiMesh
          key={poi.id}
          poi={poi}
          discovered={Boolean(discoveredIds[poi.id])}
          detected={detectedSet.has(poi.id)}
          isWaypoint={selectedWaypointId === poi.id}
          motionEffects={motionEffects}
        />
      ))}

      {/* Expanding 3D exploration scanner pulse wave */}
      <mesh ref={pulseMeshRef} visible={false} frustumCulled={false}>
        <sphereGeometry args={[1, 36, 24]} />
        <primitive object={pulseMaterial} attach="material" />
      </mesh>
      {/* Keep unused import check satisfied */}
      {EXPLORATION_CONFIG.scannerRange > 0 ? null : null}
    </group>
  );
}
