import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraMode, GameScreen } from '../core/GameConfig';
import { shipRuntime } from '../core/ShipTelemetry';
import { SPACE_STATIONS } from '../../data/planets';

interface ShipCameraProps {
  cameraMode: CameraMode;
  screen: GameScreen;
  cameraDistance: number;
  motionEffects: boolean;
}

const desiredPos = new THREE.Vector3();
const desiredLookAt = new THREE.Vector3();
const smoothedLookAt = new THREE.Vector3(0, -8, -165);
const offsetVec = new THREE.Vector3();
const forwardVec = new THREE.Vector3();
const upVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
const targetQuat = new THREE.Quaternion();
const lookMatrix = new THREE.Matrix4();

export function ShipCamera({
  cameraMode,
  screen,
  cameraDistance,
  motionEffects,
}: ShipCameraProps) {
  const { camera } = useThree();
  const initializedRef = useRef(false);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const persp = camera as THREE.PerspectiveCamera;

    if (screen === 'menu') {
      // Hero cinematic angle framing the Astra ship on the right-center with Terranova + Helios Station behind
      const sway = motionEffects ? Math.sin(t * 0.22) * 2.2 : 0;
      const elev = motionEffects ? Math.cos(t * 0.18) * 1.0 : 0;
      desiredPos.set(
        shipRuntime.position.x + 4.8 + sway,
        shipRuntime.position.y + 3.2 + elev,
        shipRuntime.position.z + 10.6,
      );
      desiredLookAt.set(
        shipRuntime.position.x - 4.4,
        shipRuntime.position.y - 2.6,
        shipRuntime.position.z - 42,
      );

      if (!initializedRef.current) {
        camera.position.copy(desiredPos);
        smoothedLookAt.copy(desiredLookAt);
        initializedRef.current = true;
      } else {
        const lerp = 1 - Math.exp(-3.2 * dt);
        camera.position.lerp(desiredPos, lerp);
        smoothedLookAt.lerp(desiredLookAt, lerp);
      }
      camera.up.set(0, 1, 0);
      camera.lookAt(smoothedLookAt);
      if (persp.isPerspectiveCamera) {
        persp.fov += (50 - persp.fov) * Math.min(1, dt * 4);
        persp.updateProjectionMatrix();
      }
      return;
    }

    if (screen === 'docked') {
      // Graceful orbital showcase around Helios Station while docked
      const station = SPACE_STATIONS[0];
      const angle = motionEffects ? t * 0.18 : 0.4;
      desiredPos.set(
        station.position[0] + Math.cos(angle) * 28,
        station.position[1] + 9 + Math.sin(angle * 0.7) * 3,
        station.position[2] + Math.sin(angle) * 28,
      );
      desiredLookAt.set(station.position[0], station.position[1], station.position[2]);
      const lerp = 1 - Math.exp(-2.8 * dt);
      camera.position.lerp(desiredPos, lerp);
      smoothedLookAt.lerp(desiredLookAt, lerp);
      camera.up.set(0, 1, 0);
      camera.lookAt(smoothedLookAt);
      return;
    }

    // Active flight modes (third-person & cockpit)
    forwardVec.set(0, 0, -1).applyQuaternion(shipRuntime.quaternion);
    upVec.set(0, 1, 0).applyQuaternion(shipRuntime.quaternion);
    rightVec.set(1, 0, 0).applyQuaternion(shipRuntime.quaternion);

    if (cameraMode === 'cockpit') {
      // Mounted at forward canopy view
      desiredPos
        .copy(shipRuntime.position)
        .addScaledVector(upVec, 0.55)
        .addScaledVector(forwardVec, 1.35);

      camera.position.copy(desiredPos);
      camera.quaternion.copy(shipRuntime.quaternion);

      if (persp.isPerspectiveCamera) {
        const targetFov = shipRuntime.isBoosting && motionEffects ? 72 : 62;
        persp.fov += (targetFov - persp.fov) * Math.min(1, dt * 6);
        persp.updateProjectionMatrix();
      }
      initializedRef.current = true;
      return;
    }

    // Third-person chase camera with smooth lag, subtle boost pullback, and bank follow
    const boostPullback = shipRuntime.isBoosting && motionEffects ? 2.6 : 0;
    const speedPullback = motionEffects ? Math.min(1.6, shipRuntime.speed * 0.015) : 0;
    const lateralLag = motionEffects ? THREE.MathUtils.clamp(shipRuntime.angularVelocity.y * 1.15, -1.6, 1.6) : 0;

    offsetVec
      .copy(forwardVec)
      .multiplyScalar(-(cameraDistance + boostPullback + speedPullback))
      .addScaledVector(upVec, cameraDistance * 0.27)
      .addScaledVector(rightVec, lateralLag);

    desiredPos.copy(shipRuntime.position).add(offsetVec);
    desiredLookAt
      .copy(shipRuntime.position)
      .addScaledVector(forwardVec, 24)
      .addScaledVector(upVec, 1.1);

    if (!initializedRef.current) {
      camera.position.copy(desiredPos);
      smoothedLookAt.copy(desiredLookAt);
      initializedRef.current = true;
    } else {
      const posLerp = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(desiredPos, posLerp);
    }

    lookMatrix.lookAt(camera.position, desiredLookAt, upVec);
    targetQuat.setFromRotationMatrix(lookMatrix);
    const rotLerp = 1 - Math.exp(-9.0 * dt);
    camera.quaternion.slerp(targetQuat, rotLerp);

    if (persp.isPerspectiveCamera) {
      const targetFov = shipRuntime.isBoosting && motionEffects ? 68 : 56;
      persp.fov += (targetFov - persp.fov) * Math.min(1, dt * 5);
      persp.updateProjectionMatrix();
    }
  });

  return null;
}
