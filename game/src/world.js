// The dawn run down Ember Coast: nine courier rings strung over a waking
// valley, six thunderheads parked beside the line, and one lit strip at the
// far end. The course is fixed and hand-placed, so a gust that shoves you
// wide on ring four is a lesson you can actually learn from, not dice.
// Coordinates: x east, z south (north is -z), y altitude in metres.

export const RINGS = [
  { x: 0,    y: 255, z: 420,   r: 96 },
  { x: -300, y: 335, z: -160,  r: 93 },
  { x: 275,  y: 220, z: -740,  r: 91 },
  { x: -225, y: 400, z: -1320, r: 89 },
  { x: 205,  y: 295, z: -1900, r: 87 },
  { x: -345, y: 235, z: -2480, r: 85 },
  { x: 315,  y: 425, z: -3060, r: 83 },
  { x: -160, y: 315, z: -3620, r: 86 },
  { x: 0,    y: 285, z: -4160, r: 97 },
];

export const RUNWAY = { x: 0, zNear: -4560, zFar: -5380, halfWidth: 62 };

export const TOWERS = [
  { x: 360, z: 240, h: 215 }, { x: -450, z: -460, h: 265 },
  { x: 490, z: -1040, h: 195 }, { x: -540, z: -1640, h: 305 },
  { x: 450, z: -2240, h: 235 }, { x: -490, z: -2840, h: 205 },
  { x: 540, z: -3440, h: 285 }, { x: -410, z: -3980, h: 175 },
  { x: 395, z: -4380, h: 155 }, { x: -360, z: -4720, h: 140 },
];

export const BALLOONS = [
  { x: 210, y: 445, z: -80, hue: 16 }, { x: -380, y: 305, z: -940, hue: 190 },
  { x: 395, y: 510, z: -1580, hue: 42 }, { x: -315, y: 480, z: -2200, hue: 145 },
  { x: 275, y: 350, z: -2800, hue: 268 }, { x: -445, y: 400, z: -3380, hue: 322 },
  { x: 330, y: 460, z: -3920, hue: 96 },
];

// Six storm cells this run, each close enough to the racing line that the
// cheap route and the safe route are genuinely different decisions.
export const THUNDERCLOUDS = [
  { x: 345, y: 385, z: -360, r: 132 }, { x: -485, y: 465, z: -1240, r: 152 },
  { x: 445, y: 345, z: -2060, r: 126 }, { x: -395, y: 525, z: -2920, r: 156 },
  { x: 375, y: 435, z: -3540, r: 122 }, { x: -330, y: 395, z: -4080, r: 118 },
];

export const STARS = [
  { x: -150, y: 300, z: -450 }, { x: 130, y: 268, z: -1030 },
  { x: -95, y: 355, z: -1620 }, { x: 70, y: 255, z: -2190 },
  { x: -190, y: 335, z: -2760 }, { x: 160, y: 385, z: -3340 },
  { x: -80, y: 300, z: -3900 },
];

// Patchwork valley at first light: a river bending down the middle, shore
// and sea to the west, fields warming from green to wheat as the sun hits.
export function tileKind(tx, tz) {
  const riverCentre = Math.round(Math.sin(tz * 0.5) * 2.4);
  if (tx === riverCentre) return 'river';
  if (tx <= -9) return 'sea';
  if (tx === -8) return 'shore';
  const h = Math.abs((tx * 73856093) ^ (tz * 19349663)) % 100;
  if (h < 34) return 'field';
  if (h < 55) return 'meadow';
  if (h < 73) return 'wheat';
  if (h < 88) return 'forest';
  return 'orchard';
}

export const TILE_COLOURS = {
  river: '#2f86b8', sea: '#25679c', shore: '#eed49c',
  field: '#639c4b', meadow: '#84ba5e', wheat: '#e0ba5e',
  forest: '#33693f', orchard: '#97b354',
};

export function bearingTo(from, to) {
  const deg = Math.atan2(to.x - from.x, -(to.z - from.z)) * 180 / Math.PI;
  return (deg + 360) % 360;
}

export function distanceTo(from, to) {
  return Math.hypot(to.x - from.x, to.z - from.z, (to.y ?? from.y) - from.y);
}
