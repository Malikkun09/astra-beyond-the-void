import * as THREE from 'three';
import { FLIGHT_CONFIG } from '../core/GameConfig';
import type { ShipRuntimeState } from '../core/ShipTelemetry';
import type { FlightInputSnapshot } from '../systems/InputSystem';
import type { CollisionResult, CollisionSystem } from '../physics/CollisionSystem';

const forwardVec = new THREE.Vector3();
const localXAxis = new THREE.Vector3(1, 0, 0);
const localYAxis = new THREE.Vector3(0, 1, 0);
const localZAxis = new THREE.Vector3(0, 0, 1);
const deltaQuat = new THREE.Quaternion();
const tempEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export interface FlightStepOutput {
  collision: CollisionResult;
  distanceDelta: number;
}

/**
 * Pure, frame-rate-independent 3D arcade flight controller.
 * Operates directly on ShipRuntimeState with zero per-frame heap allocations.
 */
export class FlightController {
  private boostLockedUntilRecharge = false;

  step(
    state: ShipRuntimeState,
    input: FlightInputSnapshot,
    rawDelta: number,
    collisionSolver?: CollisionSystem,
  ): FlightStepOutput {
    const dt = Math.min(Math.max(rawDelta, 0.0001), 0.05);

    // 1. Angular acceleration + smooth damping (pitch, yaw, roll in ship-local axes)
    const targetPitchVel = input.pitchInput * FLIGHT_CONFIG.pitchRate;
    const targetYawVel = input.yawInput * FLIGHT_CONFIG.yawRate;
    const targetRollVel = (input.rollLeft - input.rollRight) * FLIGHT_CONFIG.rollRate;

    const angLerp = 1 - Math.exp(-FLIGHT_CONFIG.angularDamping * dt);
    state.angularVelocity.x += (targetPitchVel - state.angularVelocity.x) * angLerp;
    state.angularVelocity.y += (targetYawVel - state.angularVelocity.y) * angLerp;
    state.angularVelocity.z += (targetRollVel - state.angularVelocity.z) * angLerp;

    // Apply local rotation increments
    if (Math.abs(state.angularVelocity.y) > 0.00001) {
      deltaQuat.setFromAxisAngle(localYAxis, state.angularVelocity.y * dt);
      state.quaternion.multiply(deltaQuat);
    }
    if (Math.abs(state.angularVelocity.x) > 0.00001) {
      deltaQuat.setFromAxisAngle(localXAxis, state.angularVelocity.x * dt);
      state.quaternion.multiply(deltaQuat);
    }
    if (Math.abs(state.angularVelocity.z) > 0.00001) {
      deltaQuat.setFromAxisAngle(localZAxis, state.angularVelocity.z * dt);
      state.quaternion.multiply(deltaQuat);
    }
    state.quaternion.normalize();

    // 2. Boost energy management
    if (state.boostEnergy <= 1) {
      this.boostLockedUntilRecharge = true;
    } else if (state.boostEnergy >= FLIGHT_CONFIG.boostMinToEngage) {
      this.boostLockedUntilRecharge = false;
    }

    const wantsBoost = input.boost && !input.brake && input.thrustForward > 0.05;
    const canBoost = wantsBoost && !this.boostLockedUntilRecharge && state.boostEnergy > 0;
    state.isBoosting = canBoost;

    if (canBoost) {
      state.boostEnergy = Math.max(0, state.boostEnergy - FLIGHT_CONFIG.boostDrainPerSec * dt);
    } else {
      state.boostEnergy = Math.min(100, state.boostEnergy + FLIGHT_CONFIG.boostRechargePerSec * dt);
    }

    // 3. Linear thrust & velocity integration
    forwardVec.set(0, 0, -1).applyQuaternion(state.quaternion);
    state.isBraking = input.brake;
    state.isThrusting = input.thrustForward > 0.05 || input.thrustReverse > 0.05;

    if (input.brake) {
      const currentSpeed = state.velocity.length();
      if (currentSpeed > 0.01) {
        const drop = Math.min(currentSpeed, FLIGHT_CONFIG.brakeDecel * dt);
        state.velocity.multiplyScalar((currentSpeed - drop) / currentSpeed);
      } else {
        state.velocity.set(0, 0, 0);
      }
      state.throttle += (0 - state.throttle) * Math.min(1, dt * 8);
    } else {
      const accel = canBoost
        ? FLIGHT_CONFIG.boostAccel
        : input.thrustForward > 0
          ? FLIGHT_CONFIG.forwardAccel
          : FLIGHT_CONFIG.reverseAccel;

      const netThrust = input.thrustForward - input.thrustReverse;
      if (Math.abs(netThrust) > 0.001) {
        state.velocity.addScaledVector(forwardVec, netThrust * accel * dt);
      }

      // Smooth linear drag / inertial dampening for responsive exploration feel
      const dampFactor = Math.exp(-FLIGHT_CONFIG.linearDamping * dt * (Math.abs(netThrust) > 0.01 ? 0.55 : 0.85));
      state.velocity.multiplyScalar(dampFactor);

      // Enforce forward / boost / reverse speed caps
      const forwardProjection = state.velocity.dot(forwardVec);
      const maxSpeed = canBoost
        ? FLIGHT_CONFIG.maxBoostSpeed
        : forwardProjection < 0
          ? FLIGHT_CONFIG.maxReverseSpeed
          : FLIGHT_CONFIG.maxCruiseSpeed;

      const totalSpeed = state.velocity.length();
      if (totalSpeed > maxSpeed) {
        state.velocity.multiplyScalar(maxSpeed / totalSpeed);
      }

      const targetThrottle = canBoost ? 1 : netThrust * 0.72;
      state.throttle += (targetThrottle - state.throttle) * Math.min(1, dt * 6);
    }

    // 4. Advance position
    const prevX = state.position.x;
    const prevY = state.position.y;
    const prevZ = state.position.z;

    state.position.addScaledVector(state.velocity, dt);

    // 5. Collision & atmosphere boundary resolution
    let collision: CollisionResult = { collided: false, source: '', severity: 0 };
    if (collisionSolver) {
      collision = collisionSolver.resolve(state.position, state.velocity);
      if (collision.collided) {
        state.collisionFlash = Math.max(state.collisionFlash, 0.55 + collision.severity * 0.45);
        state.hullIntegrity = Math.max(25, state.hullIntegrity - collision.severity * 12);
      }
    }

    // Gentle hull shield self-repair & ship energy balance
    state.collisionFlash = Math.max(0, state.collisionFlash - dt * 1.8);
    if (!collision.collided && state.hullIntegrity < 100) {
      state.hullIntegrity = Math.min(100, state.hullIntegrity + dt * 1.4);
    }
    const targetEnergy = canBoost ? 78 : state.scannerPulseActive ? 86 : 100;
    state.shipEnergy += (targetEnergy - state.shipEnergy) * Math.min(1, dt * 2.5);

    // 6. Telemetry outputs
    const dx = state.position.x - prevX;
    const dy = state.position.y - prevY;
    const dz = state.position.z - prevZ;
    const distanceDelta = Math.sqrt(dx * dx + dy * dy + dz * dz);
    state.distanceTravelled += distanceDelta;
    state.speed = state.velocity.length();
    state.forwardSpeed = state.velocity.dot(forwardVec);

    tempEuler.setFromQuaternion(state.quaternion, 'YXZ');
    const deg = 180 / Math.PI;
    state.headingDeg = (((-tempEuler.y * deg) % 360) + 360) % 360;
    state.pitchDeg = tempEuler.x * deg;
    state.rollDeg = tempEuler.z * deg;

    return { collision, distanceDelta };
  }
}

export const flightController = new FlightController();
