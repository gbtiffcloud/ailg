export const PALETTE = {
  background: 0x02030a,
  fogColor: 0x02030a,
  fogNear: 20,
  fogFar: 48,
  exposure: 0.92,
  ambient: 0.2,
  key: { color: 0xfff0d8, intensity: 1.45, x: 8, y: 22, z: 10 },
  fill: { color: 0x3f6cff, intensity: 0.18 },
  rim: { color: 0x9fe8ff, intensity: 0.55 },
  floor: { color: 0x0c1428, roughness: 0.95, metalness: 0.03, envMapIntensity: 0.06 },
  wallBody: { color: 0x2c3d72, emissive: 0x18265a, emissiveIntensity: 0.5, roughness: 0.6, metalness: 0.2 },
  wallCap: { color: 0x2f6fd0, emissive: 0x74d0ff, emissiveIntensity: 1.25, width: 0.045, height: 0.03 },
  door: { color: 0xff7bd0, emissive: 0xff56c0, emissiveIntensity: 0.9 },
  pellet: { color: 0xffe6a8, emissive: 0xffc247, emissiveIntensity: 1.1 },
  stone: { color: 0x7fe4ff, emissive: 0x35c8ff, emissiveIntensity: 1.5 },
  heroScale: 1.95,
  ghostScale: 1.7,
  wallHeight: 0.78,
  heroLightIntensity: 2.6,
  characterEnv: 0.35,
  bloom: { strength: 0.22, radius: 0.5, threshold: 1.0 },
} as const;

export const CAMERA = {
  follow: { height: 13.5, back: 5.4, lookAhead: -0.9, fovPortrait: 46, fovLandscape: 42 },
  board: { height: 29, back: 12.5, fovPortrait: 60, fovLandscape: 44 },
  chase: { back: 3.4, height: 4.2, fovPortrait: 60, fovLandscape: 54 },
} as const;
