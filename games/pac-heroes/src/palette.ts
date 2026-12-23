export const PALETTE = {
  background: 0x04060e,
  fogColor: 0x03050c,
  fogNear: 22,
  fogFar: 56,
  exposure: 0.82,
  ambient: 0.32,
  key: { color: 0xfff1dd, intensity: 1.25, x: 9, y: 20, z: 12 },
  fill: { color: 0x4f7cff, intensity: 0.26 },
  rim: { color: 0x8ff0ff, intensity: 0.3 },
  floor: { color: 0xa9b6e6, roughness: 0.86, metalness: 0.08, envMapIntensity: 0.35 },
  wallBody: { color: 0x101a3a, emissive: 0x16265c, emissiveIntensity: 0.45, roughness: 0.6, metalness: 0.25 },
  wallCap: { color: 0x2f6fd0, emissive: 0x63b4ff, emissiveIntensity: 1, width: 0.05, height: 0.035 },
  door: { color: 0xff7bd0, emissive: 0xff56c0, emissiveIntensity: 0.9 },
  pellet: { color: 0xffe6a8, emissive: 0xffc94d, emissiveIntensity: 0.75 },
  stone: { color: 0x6fd8f0, emissive: 0x2bb4e8, emissiveIntensity: 1.1 },
  heroScale: 1.95,
  ghostScale: 1.7,
  wallHeight: 0.78,
  heroLightIntensity: 2.6,
  characterEnv: 0.6,
} as const;

export const CAMERA = {
  follow: { height: 13.5, back: 5.4, lookAhead: -0.9, fovPortrait: 46, fovLandscape: 42 },
  board: { height: 29, back: 12.5, fovPortrait: 60, fovLandscape: 44 },
  chase: { back: 3.4, height: 4.2, fovPortrait: 60, fovLandscape: 54 },
} as const;
