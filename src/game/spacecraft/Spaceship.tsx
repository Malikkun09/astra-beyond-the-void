import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SHIP_LIVERIES } from '../core/GameConfig';
import type { CameraMode, GraphicsQuality, ShipLiveryId } from '../core/GameConfig';
import { shipRuntime } from '../core/ShipTelemetry';
import { EngineEffects } from './EngineEffects';

interface SpaceshipProps {
  livery: ShipLiveryId;
  quality: GraphicsQuality;
  cameraMode: CameraMode;
  motionEffects: boolean;
}

/**
 * Modular procedural Astra-IV Explorer Spacecraft.
 * Hierarchy: MainBody, Cockpit, Wings, EngineLeft, EngineRight, EngineGlow,
 * NavigationLights, Antenna, MechanicalDetails — decoupled from FlightController
 * so any GLB spacecraft asset can drop in without altering flight code.
 */
export function Spaceship({ livery, quality, cameraMode, motionEffects }: SpaceshipProps) {
  const rootRef = useRef<THREE.Group>(null);
  const visualTiltRef = useRef<THREE.Group>(null);
  const strobeRef = useRef<THREE.MeshBasicMaterial>(null);
  const engineLightRef = useRef<THREE.PointLight>(null);

  const colors = SHIP_LIVERIES[livery];

  // Swept wing shape extruded smoothly for refined aerospace silhouette
  const { leftWingGeo, rightWingGeo, finGeo } = useMemo(() => {
    const makeWing = (mirror: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, -1.2);
      shape.lineTo(mirror * 3.15, 0.95);
      shape.lineTo(mirror * 2.95, 1.85);
      shape.lineTo(mirror * 0.5, 1.55);
      shape.lineTo(0, 1.35);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      geo.rotateX(Math.PI / 2);
      return geo;
    };

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(1.25, 0.95);
    finShape.lineTo(1.65, 0.95);
    finShape.lineTo(0.95, 0);
    finShape.closePath();
    const fGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
    fGeo.rotateY(Math.PI / 2);

    return {
      leftWingGeo: makeWing(-1),
      rightWingGeo: makeWing(1),
      finGeo: fGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      leftWingGeo.dispose();
      rightWingGeo.dispose();
      finGeo.dispose();
    };
  }, [leftWingGeo, rightWingGeo, finGeo]);

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    rootRef.current.position.copy(shipRuntime.position);
    rootRef.current.quaternion.copy(shipRuntime.quaternion);

    // Subtle secondary aerodynamic visual banking & idle hover micro-motion
    if (visualTiltRef.current) {
      const targetBank = THREE.MathUtils.clamp(-shipRuntime.angularVelocity.y * 0.28, -0.35, 0.35);
      const targetPitch = THREE.MathUtils.clamp(shipRuntime.angularVelocity.x * 0.12, -0.18, 0.18);
      const lerp = 1 - Math.exp(-8 * Math.min(delta, 0.05));
      visualTiltRef.current.rotation.z += (targetBank - visualTiltRef.current.rotation.z) * lerp;
      visualTiltRef.current.rotation.x += (targetPitch - visualTiltRef.current.rotation.x) * lerp;
      visualTiltRef.current.position.y = motionEffects
        ? Math.sin(state.clock.elapsedTime * 2.2) * 0.045
        : 0;
    }

    // Navigation dorsal strobe blink
    if (strobeRef.current) {
      const blink = Math.sin(state.clock.elapsedTime * 5.2) > 0.72 ? 1.0 : 0.12;
      strobeRef.current.opacity = blink;
    }

    // Dynamic engine glow light intensity
    if (engineLightRef.current) {
      const targetIntensity = shipRuntime.isBoosting
        ? 42
        : shipRuntime.isThrusting
          ? 24
          : 12;
      engineLightRef.current.intensity +=
        (targetIntensity - engineLightRef.current.intensity) * Math.min(1, delta * 8);
    }
  });

  const isVisible = cameraMode !== 'cockpit';

  return (
    <group ref={rootRef} name="Ship" visible={isVisible}>
      <group ref={visualTiltRef}>
        {/* MAIN BODY — Sculpted exploration hull */}
        <group name="MainBody">
          {/* Core center fuselage */}
          <mesh position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.58, 0.92, 3.6, 8]} />
            <meshStandardMaterial color={colors.hullTint} metalness={0.58} roughness={0.3} />
          </mesh>
          {/* Tapered aerodynamic nosecone */}
          <mesh position={[0, -0.04, -2.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.58, 2.15, 8]} />
            <meshStandardMaterial color={colors.hullTint} metalness={0.54} roughness={0.32} />
          </mesh>
          {/* Armored dark graphite underbelly keel */}
          <mesh position={[0, -0.34, 0.1]}>
            <boxGeometry args={[1.18, 0.34, 3.6]} />
            <meshStandardMaterial color="#19283B" metalness={0.72} roughness={0.42} />
          </mesh>
          {/* Dorsal structural spine + accent trim */}
          <mesh position={[0, 0.48, 0.68]}>
            <boxGeometry args={[0.42, 0.26, 2.35]} />
            <meshStandardMaterial color="#273A52" metalness={0.68} roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.62, 0.68]}>
            <boxGeometry args={[0.14, 0.05, 2.1]} />
            <meshStandardMaterial
              color={colors.accent}
              emissive={colors.accent}
              emissiveIntensity={1.5}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* COCKPIT — Sleek forward panoramic canopy */}
        <group name="Cockpit" position={[0, 0.34, -0.98]}>
          <mesh scale={[0.72, 0.42, 1.55]}>
            <sphereGeometry args={[0.76, 20, 14]} />
            <meshStandardMaterial
              color="#0B1F38"
              metalness={0.45}
              roughness={0.12}
              emissive="#1A5478"
              emissiveIntensity={0.5}
            />
          </mesh>
          {/* Canopy structural arch */}
          <mesh position={[0, 0.14, 0.28]} rotation={[0.25, 0, 0]}>
            <torusGeometry args={[0.5, 0.04, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#2E4259" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>

        {/* WINGS — Swept delta exploration wings + winglets + livery stripes */}
        <group name="Wings" position={[0, -0.02, 0.2]}>
          <mesh geometry={leftWingGeo} position={[-0.42, 0.05, 0]}>
            <meshStandardMaterial color={colors.hullTint} metalness={0.55} roughness={0.34} />
          </mesh>
          <mesh geometry={rightWingGeo} position={[0.42, 0.05, 0]}>
            <meshStandardMaterial color={colors.hullTint} metalness={0.55} roughness={0.34} />
          </mesh>
          {/* Wingtip angled vertical stabilizers */}
          <mesh position={[-3.38, 0.36, 1.35]} rotation={[0, 0, 0.38]}>
            <boxGeometry args={[0.08, 0.85, 0.95]} />
            <meshStandardMaterial color="#22354C" metalness={0.7} roughness={0.34} />
          </mesh>
          <mesh position={[3.38, 0.36, 1.35]} rotation={[0, 0, -0.38]}>
            <boxGeometry args={[0.08, 0.85, 0.95]} />
            <meshStandardMaterial color="#22354C" metalness={0.7} roughness={0.34} />
          </mesh>
          {/* Luminous wing accent strips */}
          <mesh position={[-1.9, 0.1, 0.65]} rotation={[0, 0.56, 0]}>
            <boxGeometry args={[2.1, 0.04, 0.12]} />
            <meshStandardMaterial
              color={colors.accent}
              emissive={colors.accent}
              emissiveIntensity={1.4}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[1.9, 0.1, 0.65]} rotation={[0, -0.56, 0]}>
            <boxGeometry args={[2.1, 0.04, 0.12]} />
            <meshStandardMaterial
              color={colors.accent}
              emissive={colors.accent}
              emissiveIntensity={1.4}
              toneMapped={false}
            />
          </mesh>
          {/* Twin tail stabilizer fins */}
          <mesh geometry={finGeo} position={[-0.62, 0.28, 1.85]} rotation={[0, 0, 0.28]}>
            <meshStandardMaterial color="#273B52" metalness={0.68} roughness={0.32} />
          </mesh>
          <mesh geometry={finGeo} position={[0.62, 0.28, 1.85]} rotation={[0, 0, -0.28]}>
            <meshStandardMaterial color="#273B52" metalness={0.68} roughness={0.32} />
          </mesh>
        </group>

        {/* ENGINE LEFT */}
        <group name="EngineLeft" position={[-0.94, -0.06, 1.25]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.44, 2.05, 16]} />
            <meshStandardMaterial color="#314459" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 1.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.38, 0.34, 16]} />
            <meshStandardMaterial color="#182330" metalness={0.86} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0, 1.16]}>
            <circleGeometry args={[0.29, 16]} />
            <meshBasicMaterial color={colors.glow} toneMapped={false} />
          </mesh>
        </group>

        {/* ENGINE RIGHT */}
        <group name="EngineRight" position={[0.94, -0.06, 1.25]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.44, 2.05, 16]} />
            <meshStandardMaterial color="#314459" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 1.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.38, 0.34, 16]} />
            <meshStandardMaterial color="#182330" metalness={0.86} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0, 1.16]}>
            <circleGeometry args={[0.29, 16]} />
            <meshBasicMaterial color={colors.glow} toneMapped={false} />
          </mesh>
        </group>

        {/* ENGINE GLOW + EXHAUST PARTICLES */}
        <group name="EngineGlow">
          <EngineEffects quality={quality} glowColor={colors.glow} motionEffects={motionEffects} />
          <pointLight ref={engineLightRef} position={[0, 0, 3.2]} color={colors.glow} intensity={16} distance={22} decay={2} />
        </group>

        {/* NAVIGATION LIGHTS */}
        <group name="NavigationLights">
          <mesh position={[-3.52, 0.65, 1.52]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshBasicMaterial color="#FF6370" toneMapped={false} />
          </mesh>
          <mesh position={[3.52, 0.65, 1.52]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshBasicMaterial color="#67DDF5" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.72, 1.55]}>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshBasicMaterial ref={strobeRef} color="#EAF3FA" transparent opacity={0.85} toneMapped={false} />
          </mesh>
        </group>

        {/* ANTENNA & DEEP-SPACE SENSOR PROBES */}
        <group name="Antenna">
          {/* Forward optical spectrometer needles */}
          <mesh position={[-0.22, -0.14, -3.55]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.032, 0.85, 8]} />
            <meshStandardMaterial color="#9FB5C9" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0.22, -0.14, -3.55]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.032, 0.85, 8]} />
            <meshStandardMaterial color="#9FB5C9" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Dorsal comms dish */}
          <mesh position={[0, 0.74, 0.05]} rotation={[-0.4, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.05, 0.14, 14]} />
            <meshStandardMaterial color="#B9C9DA" metalness={0.78} roughness={0.24} />
          </mesh>
        </group>

        {/* MECHANICAL DETAILS — RCS pods & radiator louvers */}
        <group name="MechanicalDetails">
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * 0.72, 0.14, -0.55]}>
                <boxGeometry args={[0.24, 0.22, 0.92]} />
                <meshStandardMaterial color="#233447" metalness={0.76} roughness={0.35} />
              </mesh>
              <mesh position={[side * 0.66, -0.22, 1.3]}>
                <boxGeometry args={[0.26, 0.16, 1.15]} />
                <meshStandardMaterial color="#1C2A3B" metalness={0.82} roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
