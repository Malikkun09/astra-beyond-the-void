# Game Design Document — ASTRA: Beyond the Void

## Core Fantasy & Pillars

ASTRA is a calm, mysterious, non-combat **3D space exploration simulator**. The player pilots the independent survey craft **ASTRA-IV** across a newly charted star system, guided by curiosity, long-range scanning, environmental storytelling, and mission uplinks.

1. **Freedom of Flight**: Responsive 6-DOF arcade spacecraft handling with momentum, roll, pitch/yaw, plasma boost, and instant braking.
2. **Discovery Over Combat**: Progress comes from locating signals, flying through asteroid fields and planetary orbits, performing proximity scans, and unlocking scientific archive entries.
3. **Environmental Contrast**: Five visually distinct celestial worlds framed against deep space, soft nebulae, and realistic rim lighting.
4. **Cohesive Aerospace Interface**: Subtle translucent instrumentation that frames the 3D viewport rather than cluttering it.

---

## Core Gameplay Loop

1. **Launch** from Helios Orbital Station in Sector 01 (*Inner Cradle*).
2. **Pulse Scanner (`C`)** to sweep 380 units around the spacecraft and reveal nearby signals.
3. **Plot Waypoints (`M`)** using the interactive 3D Galactic Navigation Map to orient toward planets, stations, belts, or anomalies.
4. **Navigate & Approach** using thrust (`W`/`S`), roll (`A`/`D`), steering (`Mouse`/`Arrows`), boost (`Shift`), and inertial brake (`Space`).
5. **Investigate & Scan (`E`)**: Hold `E` within 62 units of an anomaly to complete a proximity scan, unlocking its scientific log, credits, and mission progress.
6. **Dock at Helios Station (`E`)**: Return when desired to restore hull & energy, browse archives, and equip unlocked spacecraft liveries.

---

## Planetary System & Sectors

### Sector 01 — Inner Cradle (`SEC-01`)
- **Terranova**: Temperate oceanic cradle with deep seas, emerald continents, highlands, polar ice caps, rotating cloud formations, and a Rayleigh-style blue atmospheric glow.
- **Helios Orbital Station**: Active dual-ring centrifuge survey outpost with glowing cyan docking collar, solar arrays, and customization terminal.

### Sector 02 — Aegis Belt & Volcanic Rim (`SEC-02`)
- **Aegis Asteroid Belt**: Dense curved debris arc of rotating rocky and metallic asteroids concealing the *Echo-7 Harmonic Signal* and *Ferro-Crystalline Drift*.
- **Vesper**: Dark basaltic volcanic world laced with incandescent molten lava fissures that illuminate the night hemisphere beneath a warm crimson-amber exosphere.

### Sector 03 — Frost Expanse (`SEC-03`)
- **Borealis**: Glacial ice world fractured by luminous cyan crevasses and crowned with shimmering animated polar auroras.
- **Relay-09 Research Outpost**: Silent, partially fractured abandoned research platform broadcasting a reserve blue distress beacon.

### Sector 04 — Obsidian Veil (`SEC-04`)
- **Nyx**: Enigmatic low-albedo world veiled in muted violet haze, marked by subtle glowing canyon veins and the orbiting *Nyx Resonance Monolith*.

### Sector 05 — Outer Reach (`SEC-05`)
- **Aurelion**: Massive banded golden-amber gas giant encircled by a translucent multi-division planetary ring system (with real planetary shadow projection across the rings) and two orbiting moons (*Solis I* and *Solis II*).

---

## Mission Progression

| Mission | Title | Objective | Reward |
| --- | --- | --- | --- |
| `MISSION 001` | First Contact | Scan the Helios Calibration Buoy near Terranova | 250 Credits · Telemetry Uplink |
| `MISSION 002` | Unknown Signal | Investigate Echo-7 Harmonic Signal in Aegis Belt | 400 Credits · **Solaris Gold** Livery |
| `MISSION 003` | Deep Scan | Record any 3 exploration discoveries | 500 Credits · Extended Archive Record |
| `MISSION 004` | The Silent Station | Investigate Relay-09 Archive Core near Borealis | 650 Credits · **Void Resonance** Livery |
| `MISSION 005` | Beyond the Blue | Reach Sector 05 (Aurelion) or scan Aurelion Ring Echo | 900 Credits · **Aurora Deep Range** Livery |
