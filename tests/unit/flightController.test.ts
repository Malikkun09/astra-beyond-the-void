import { describe, expect, it, beforeEach } from 'vitest';
import { FLIGHT_CONFIG } from '../../src/game/core/GameConfig';
import { resetShipRuntime, shipRuntime } from '../../src/game/core/ShipTelemetry';
import { CollisionSystem } from '../../src/game/physics/CollisionSystem';
import { FlightController } from '../../src/game/spacecraft/FlightController';
import type { FlightInputSnapshot } from '../../src/game/systems/InputSystem';

const idleInput: FlightInputSnapshot = {
  thrustForward: 0,
  thrustReverse: 0,
  rollLeft: 0,
  rollRight: 0,
  pitchInput: 0,
  yawInput: 0,
  boost: false,
  brake: false,
  interactHeld: false,
};

describe('FlightController & CollisionSystem', () => {
  let controller: FlightController;

  beforeEach(() => {
    resetShipRuntime([0, 0, 0], [0, 0, 0]);
    controller = new FlightController();
  });

  it('accelerates forward smoothly and advances ship position', () => {
    const startZ = shipRuntime.position.z;
    for (let i = 0; i < 60; i++) {
      controller.step(shipRuntime, { ...idleInput, thrustForward: 1 }, 1 / 60);
    }
    expect(shipRuntime.speed).toBeGreaterThan(20);
    expect(shipRuntime.speed).toBeLessThanOrEqual(FLIGHT_CONFIG.maxCruiseSpeed + 0.1);
    expect(shipRuntime.position.z).toBeLessThan(startZ - 10);
  });

  it('consumes boost energy during boost, exceeds cruise speed, and recharges when released', () => {
    for (let i = 0; i < 120; i++) {
      controller.step(shipRuntime, { ...idleInput, thrustForward: 1, boost: true }, 1 / 60);
    }
    expect(shipRuntime.speed).toBeGreaterThan(FLIGHT_CONFIG.maxCruiseSpeed);
    expect(shipRuntime.boostEnergy).toBeLessThan(70);
    const drained = shipRuntime.boostEnergy;

    for (let i = 0; i < 60; i++) {
      controller.step(shipRuntime, idleInput, 1 / 60);
    }
    expect(shipRuntime.boostEnergy).toBeGreaterThan(drained);
  });

  it('decelerates quickly under emergency braking', () => {
    for (let i = 0; i < 60; i++) {
      controller.step(shipRuntime, { ...idleInput, thrustForward: 1 }, 1 / 60);
    }
    const preBrakeSpeed = shipRuntime.speed;
    expect(preBrakeSpeed).toBeGreaterThan(20);

    for (let i = 0; i < 60; i++) {
      controller.step(shipRuntime, { ...idleInput, brake: true }, 1 / 60);
    }
    expect(shipRuntime.speed).toBeLessThan(1);
  });

  it('applies pitch, yaw, and roll with smooth angular damping', () => {
    const initialQuat = shipRuntime.quaternion.clone();
    for (let i = 0; i < 20; i++) {
      controller.step(
        shipRuntime,
        { ...idleInput, pitchInput: 0.7, yawInput: -0.5, rollLeft: 1 },
        1 / 60,
      );
    }
    expect(shipRuntime.quaternion.equals(initialQuat)).toBe(false);
    const peakAngSpeed = shipRuntime.angularVelocity.length();
    expect(peakAngSpeed).toBeGreaterThan(0.5);

    for (let i = 0; i < 60; i++) {
      controller.step(shipRuntime, idleInput, 1 / 60);
    }
    expect(shipRuntime.angularVelocity.length()).toBeLessThan(peakAngSpeed * 0.15);
  });

  it('deflects spacecraft cleanly at planetary upper atmosphere boundaries', () => {
    const solver = new CollisionSystem();
    // Place ship moving directly into Terranova ([0, -18, -165], radius 48)
    shipRuntime.position.set(0, -18, -110);
    shipRuntime.velocity.set(0, 0, -40);
    const { collision } = controller.step(shipRuntime, idleInput, 1 / 60, solver);
    expect(collision.collided).toBe(true);
    expect(collision.source).toContain('Terranova');
    expect(shipRuntime.velocity.z).toBeGreaterThan(0);
  });
});
