export interface FlightInputSnapshot {
  thrustForward: number; // 0..1
  thrustReverse: number; // 0..1
  rollLeft: number; // 0..1
  rollRight: number; // 0..1
  pitchInput: number; // -1..1 (positive pitches nose up)
  yawInput: number; // -1..1 (positive yaws left)
  boost: boolean;
  brake: boolean;
  interactHeld: boolean;
}

export interface InputActionCallbacks {
  onScanPulse?: () => void;
  onToggleCamera?: () => void;
  onToggleMap?: () => void;
  onToggleDatabase?: () => void;
  onToggleMissions?: () => void;
  onEscape?: () => void;
  onInteractPress?: () => void;
  onPointerLockChange?: (locked: boolean) => void;
  onFirstGesture?: () => void;
}

/**
 * Centralized keyboard, mouse (pointer-lock + drag fallback), and touch input manager.
 * Properly cleans up every listener on detach().
 */
export class InputSystem {
  private keys = new Set<string>();
  private mouseDeltaX = 0;
  private mouseDeltaY = 0;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerLocked = false;
  private hasFiredFirstGesture = false;
  private attached = false;
  private canvasElement: HTMLElement | null = null;
  private callbacks: InputActionCallbacks = {};

  // Virtual touch controls state
  public touchState = {
    thrustForward: 0,
    thrustReverse: 0,
    pitch: 0,
    yaw: 0,
    roll: 0,
    boost: false,
    brake: false,
    interactHeld: false,
  };

  setCallbacks(callbacks: InputActionCallbacks): void {
    this.callbacks = callbacks;
  }

  setCanvasElement(el: HTMLElement | null): void {
    this.canvasElement = el;
  }

  isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  requestPointerLock(): void {
    if (!this.canvasElement || typeof document === 'undefined') return;
    if (document.pointerLockElement === this.canvasElement) return;
    try {
      const result = this.canvasElement.requestPointerLock?.() as unknown;
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {
          // Silently fall back to drag/keyboard steering if pointer lock is denied
        });
      }
    } catch {
      // Ignore unsupported pointer lock errors
    }
  }

  exitPointerLock(): void {
    if (typeof document === 'undefined') return;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
  }

  attach(): void {
    if (this.attached || typeof window === 'undefined') return;
    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  detach(): void {
    if (!this.attached || typeof window === 'undefined') return;
    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.keys.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.isDragging = false;
  }

  clearKeys(): void {
    this.keys.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.isDragging = false;
  }

  private fireGesture(): void {
    if (!this.hasFiredFirstGesture) {
      this.hasFiredFirstGesture = true;
      this.callbacks.onFirstGesture?.();
    }
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    this.fireGesture();

    // Ignore hotkeys when user is typing in an input
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = event.code;
    if (!event.repeat) {
      if (code === 'KeyC') this.callbacks.onScanPulse?.();
      else if (code === 'KeyF') this.callbacks.onToggleCamera?.();
      else if (code === 'KeyM' || code === 'Tab') {
        if (code === 'Tab') event.preventDefault();
        this.callbacks.onToggleMap?.();
      } else if (code === 'KeyB') this.callbacks.onToggleDatabase?.();
      else if (code === 'KeyJ') this.callbacks.onToggleMissions?.();
      else if (code === 'KeyE') this.callbacks.onInteractPress?.();
      else if (code === 'Escape') {
        this.callbacks.onEscape?.();
      }
    }

    if (code === 'Space') {
      event.preventDefault();
    }
    this.keys.add(code);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private handleMouseDown = (event: MouseEvent): void => {
    this.fireGesture();
    if (event.button !== 0) return;
    if (this.canvasElement && event.target === this.canvasElement) {
      this.isDragging = true;
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
    }
  };

  private handleMouseUp = (): void => {
    this.isDragging = false;
  };

  private handleMouseMove = (event: MouseEvent): void => {
    if (this.pointerLocked) {
      this.mouseDeltaX += event.movementX;
      this.mouseDeltaY += event.movementY;
    } else if (this.isDragging) {
      const dx = event.clientX - this.lastPointerX;
      const dy = event.clientY - this.lastPointerY;
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
      this.mouseDeltaX += dx * 1.4;
      this.mouseDeltaY += dy * 1.4;
    }
  };

  private handleBlur = (): void => {
    this.clearKeys();
  };

  private handlePointerLockChange = (): void => {
    const locked = Boolean(
      typeof document !== 'undefined' &&
        this.canvasElement &&
        document.pointerLockElement === this.canvasElement,
    );
    this.pointerLocked = locked;
    this.callbacks.onPointerLockChange?.(locked);
  };

  /**
   * Consumes accumulated mouse deltas and merges keyboard + touch inputs into a frame snapshot.
   */
  sampleFlightInput(sensitivity = 1.0, invertY = false): FlightInputSnapshot {
    const rawMouseX = this.mouseDeltaX;
    const rawMouseY = this.mouseDeltaY;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;

    // Normalize mouse pixel movement into bounded angular steering impulse
    const mouseYaw = Math.max(-1.6, Math.min(1.6, (-rawMouseX * 0.012) * sensitivity));
    const mousePitchSign = invertY ? 1 : -1;
    const mousePitch = Math.max(-1.6, Math.min(1.6, rawMouseY * 0.012 * mousePitchSign * sensitivity));

    const keyPitch =
      (this.keys.has('ArrowUp') ? 0.85 : 0) + (this.keys.has('ArrowDown') ? -0.85 : 0);
    const keyYaw =
      (this.keys.has('ArrowLeft') ? 0.85 : 0) + (this.keys.has('ArrowRight') ? -0.85 : 0);

    const rollLeft =
      Math.max(this.keys.has('KeyA') || this.keys.has('KeyQ') ? 1 : 0, Math.max(0, -this.touchState.roll));
    const rollRight =
      Math.max(this.keys.has('KeyD') ? 1 : 0, Math.max(0, this.touchState.roll));

    return {
      thrustForward: Math.max(this.keys.has('KeyW') ? 1 : 0, this.touchState.thrustForward),
      thrustReverse: Math.max(this.keys.has('KeyS') ? 1 : 0, this.touchState.thrustReverse),
      rollLeft,
      rollRight,
      pitchInput: Math.max(-1.6, Math.min(1.6, mousePitch + keyPitch + this.touchState.pitch)),
      yawInput: Math.max(-1.6, Math.min(1.6, mouseYaw + keyYaw + this.touchState.yaw)),
      boost: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchState.boost,
      brake: this.keys.has('Space') || this.touchState.brake,
      interactHeld: this.keys.has('KeyE') || this.touchState.interactHeld,
    };
  }
}

export const inputSystem = new InputSystem();
