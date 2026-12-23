// Shared shape source for the exported clay body and its painted surface marks: [radius, height], base to rim.
// One model unit is about 50 mm. A round, hand-thrown body about 148 mm across, widest a little below the middle,
// on a low turned foot ring (about 86 mm across, 6 mm high), rising through an upright shoulder to a short collar
// where the lid seats. Slots (src/lib/graffiti.ts) keep to the belly between 0.36 and 1.24.
export const RIM_Y = 1.8;
export const BODY_PROFILE = [
  [0, 0.012], [0.8, 0.012], [0.85, 0.028], [0.87, 0.07], [0.86, 0.112], [0.9, 0.132], [1.04, 0.175], [1.21, 0.265],
  [1.35, 0.4], [1.44, 0.56], [1.48, 0.74], [1.48, 0.92], [1.45, 1.1], [1.39, 1.27], [1.29, 1.43], [1.15, 1.56],
  [1.0, 1.66], [0.88, 1.72], [0.8, 1.76], [0.76, 1.785], [0.73, RIM_Y],
];
