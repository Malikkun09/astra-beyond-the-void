import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SPACE_STATIONS } from '../../data/planets';
import { shipRuntime } from '../core/ShipTelemetry';

interface SpaceStationProps {
  motionEffects: boolean;
}

export function SpaceStation({ motionEffects }: SpaceStationProps) {
  const outerRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const dockingHaloRef = useRef<THREE.Mesh>(null);
  const derelictRef = useRef<THREE.Group>(null);

  const helios = SPACE_STATIONS[0];
  const relay09 = SPACE_STATIONS[1];

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (motionEffects) {
      if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.14;
      if (innerRingRef.current) innerRingRef.current.rotation.z -= delta * 0.22;
      if (derelictRef.current) {
        derelictRef.current.rotation.y += delta * 0.05;
        derelictRef.current.rotation.z = 0.28 + Math.sin(t * 0.25) * 0.03;
      }
    }
    if (dockingHaloRef.current) {
      const pulse = 1 + Math.sin(t * 2.4) * 0.04;
      dockingHaloRef.current.scale.setScalar(shipRuntime.canDock ? pulse * 1.08 : pulse);
    }
  });

  return (
    <group name="orbital-stations">
      {/* HELIOS ORBITAL STATION (Operational Home Outpost) */}
      <group name="helios-station" position={helios.position} rotation={[0.12, -0.35, 0.08]}>
        {/* Central spine & observation hub */}
        <mesh>
          <cylinderGeometry args={[1.6, 2.2, 22, 16]} />
          <meshStandardMaterial color="#B8C8D8" metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh position={[0, 12.2, 0]}>
          <coneGeometry args={[1.5, 4.2, 12]} />
          <meshStandardMaterial color="#8BA2B8" metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh position={[0, -12, 0]}>
          <cylinderGeometry args={[2.8, 1.4, 3.6, 12]} />
          <meshStandardMaterial color="#3A4E66" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* Command observatory ring glow */}
        <mesh position={[0, 6.4, 0]}>
          <cylinderGeometry args={[2.45, 2.45, 1.2, 24]} />
          <meshStandardMaterial
            color="#10243B"
            emissive="#67DDF5"
            emissiveIntensity={1.6}
            metalness={0.4}
            roughness={0.2}
          />
        </mesh>

        {/* Primary rotating centrifuge habitat ring */}
        <group ref={outerRingRef} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <torusGeometry args={[10.5, 1.15, 16, 64]} />
            <meshStandardMaterial color="#CFDCE8" metalness={0.62} roughness={0.3} />
          </mesh>
          {/* Illuminated habitat viewport band */}
          <mesh>
            <torusGeometry args={[10.5, 1.21, 8, 64]} />
            <meshStandardMaterial
              color="#0B192C"
              emissive="#67DDF5"
              emissiveIntensity={0.9}
              wireframe
            />
          </mesh>
          {/* 4 Structural spokes */}
          {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((angle, i) => (
            <mesh key={i} rotation={[0, 0, angle]}>
              <boxGeometry args={[20.2, 0.75, 0.75]} />
              <meshStandardMaterial color="#6D8096" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* Secondary counter-rotating science ring */}
        <group ref={innerRingRef} position={[0, -5.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <torusGeometry args={[6.4, 0.62, 12, 48]} />
            <meshStandardMaterial color="#9BB0C4" metalness={0.68} roughness={0.32} />
          </mesh>
          {[0, Math.PI / 2].map((angle, i) => (
            <mesh key={i} rotation={[0, 0, angle]}>
              <boxGeometry args={[12.2, 0.45, 0.45]} />
              <meshStandardMaterial color="#586A80" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* Photovoltaic solar wings */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 12.8, 7.5, 0]}>
            <mesh>
              <boxGeometry args={[10.5, 0.14, 3.2]} />
              <meshStandardMaterial color="#122B4A" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[-side * 5.2, 0, 0]}>
              <boxGeometry args={[3.8, 0.32, 0.32]} />
              <meshStandardMaterial color="#7C91A8" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        ))}

        {/* Forward docking bay collar + glowing cyan approach beacon */}
        <group position={[0, -2.5, 11.2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.1, 2.4, 3.5, 16, 1, true]} />
            <meshStandardMaterial color="#42556B" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={dockingHaloRef} position={[0, 0, 2.0]}>
            <torusGeometry args={[2.6, 0.12, 12, 36]} />
            <meshBasicMaterial color="#67DDF5" toneMapped={false} />
          </mesh>
          {/* Navigation beacon lights */}
          {[
            [-3.2, 2.2, 2.2],
            [3.2, 2.2, 2.2],
            [-3.2, -2.2, 2.2],
            [3.2, -2.2, 2.2],
          ].map((pos, idx) => (
            <mesh key={idx} position={pos as [number, number, number]}>
              <sphereGeometry args={[0.24, 10, 10]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#67DDF5' : '#FFBE69'} toneMapped={false} />
            </mesh>
          ))}
        </group>

        {/* Warm interior station glow */}
        <pointLight position={[0, -2, 14]} color="#67DDF5" intensity={65} distance={65} decay={2} />
      </group>

      {/* RELAY-09 ABANDONED RESEARCH OUTPOST (Mission 004: The Silent Station) */}
      <group ref={derelictRef} name="relay-09" position={relay09.position} rotation={[0.32, 0.5, 0.28]}>
        <mesh>
          <cylinderGeometry args={[1.3, 1.8, 16, 12]} />
          <meshStandardMaterial color="#465264" metalness={0.62} roughness={0.58} />
        </mesh>
        {/* Fractured partial habitat arc */}
        <mesh rotation={[Math.PI / 2, 0, 0.4]}>
          <torusGeometry args={[7.4, 0.85, 10, 32, Math.PI * 1.45]} />
          <meshStandardMaterial color="#596678" metalness={0.55} roughness={0.62} />
        </mesh>
        {/* Tilted solar truss */}
        <mesh position={[6.2, 3.2, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[8.4, 0.16, 2.2]} />
          <meshStandardMaterial color="#1A2C44" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Low-power blue reserve distress beacon */}
        <mesh position={[0, 9.2, 0]}>
          <sphereGeometry args={[0.62, 12, 12]} />
          <meshBasicMaterial color="#4B8CFF" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
