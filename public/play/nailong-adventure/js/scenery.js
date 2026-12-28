import * as T from '../vendor/three.module.js';
import {
  PI,
  tau,
  group,
  orb,
  gem,
  box,
  cone,
  ring,
  star,
  rod,
  tube,
  spot,
  glow,
  fuse,
  flat,
  lit,
} from './kit.js';
import { rng, chapters, clamp } from './run.js';
const cream = '#fff6dd',
  cedar = '#814036',
  red = '#f35437',
  copper = '#e88739',
  gold = '#ffcc43',
  pine = '#126c53';
export function windmill(p, x, y, z, s, beacon = false) {
  const g = group(p, x, y, z);
  g.scale.setScalar(s);
  cone(g, cream, 0, 2.45, 0, 1.47, 5, 0.6, 18);
  for (let i = 0; i < 3; i++)
    cone(g, beacon ? red : cedar, 0, 0.38 + i * 1.84, 0, 1.435 - i * 0.219, beacon ? 0.86 : 0.117, 0.99, 18);
  cone(g, red, 0, 5.49, 0, 1.397, 1.817, 0.07, 18);
  cone(g, cedar, 0, 4.69, 0, 1.437, 0.17, 1, 18);
  orb(g, gold, 0, 6.41, 0, 0.164);
  for (let k = 0; k < 7; k++) {
    const a = group(g);
    a.rotation.y = (k * tau) / 7;
    box(a, '#206075', 0, 2.59, 1.166, 0.369, 0.663, 0.09);
    box(a, cream, 0, 2.55, 1.22, 0.386, 0.058, 0.04);
    box(a, '#ffa538', 0, 4.366, 0.985, 0.415, 0.526, 0.105);
  }
  box(g, cedar, 0, 0.642, 1.411, 0.812, 1.365, 0.22);
  orb(g, cedar, 0, 1.25, 1.412, 0.403, 0.418, 0.11);
  const rotor = group(g, 0, 4.383, 1.559);
  if (!beacon) {
    for (let i = 0; i < 4; i++) {
      const a = group(rotor);
      a.rotation.z = (i * PI) / 2;
      box(a, cedar, 0, 1.965, 0, 0.125, 4, 0.15);
      box(a, cream, 0.327, 2.602, 0, 0.54, 2.721, 0.082);
      for (let j = 0; j < 4; j++) box(a, '#d9a667', 0.343, 1.575 + j * 0.684, 0.05, 0.637, 0.049, 0.04);
      box(a, red, 0.32, 3.692, 0.05, 0.534, 0.253, 0.053);
    }
    orb(rotor, copper, 0, 0, 0.09, 0.31);
    fuse(rotor);
    g.remove(rotor);
  }
  fuse(g);
  if (!beacon) g.add(rotor);
  else glow(g, '#ffb62a', 0, 4.32, 1.51, 3, 0.87);
  return { g, rotor };
}
function balloon(p, x, y, z, s, col) {
  const g = group(p, x, y, z);
  g.scale.setScalar(s);
  const pts = [
    [0.38, -1.4],
    [0.63, -0.995],
    [1.005, -0.48],
    [1.17, 0.12],
    [1.12, 0.59],
    [0.91, 1.015],
    [0.5, 1.32],
    [0.035, 1.43],
  ].map((a) => new T.Vector2(...a));
  for (let i = 0; i < 12; i++) {
    const m = new T.Mesh(
      new T.LatheGeometry(pts, 4, (tau * i) / 12, tau / 12 + 0.003),
      new T.MeshBasicMaterial({ color: i % 2 ? cream : col }),
    );
    g.add(m);
  }
  cone(g, cedar, 0, -1.398, 0, 0.377, 0.14, 1);
  cone(g, '#a25b38', 0, -2.135, 0, 0.244, 0.43, 1.35);
  for (const i of [-1, 1]) rod(g, cedar, [i * 0.32, -1.362, 0], [i * 0.24, -2.047, 0], 0.032);
  return (fuse(g), g);
}
function whale(p, x, y, z, s) {
  const g = group(p, x, y, z);
  g.scale.setScalar(s);
  orb(g, '#316fa2', 0, 0, 0, 3.6, 1.45, 1.34, 22);
  orb(g, '#c7ffff', 0.25, -0.47, 0.032, 3.14, 1.067, 1.328, 22);
  orb(g, '#316fa2', -2.91, 0.178, 0, 2.25, 0.9, 0.827, 18).rotation.z = -0.26;
  for (const i of [-1, 1]) {
    orb(g, '#225880', -5.19, 1.044, 0.61 * i, 1.279, 0.228, 0.698, 18).rotation.y = i * 0.449;
    orb(g, '#2c6394', 0.067, -0.791, 1.749 * i, 0.721, 0.24, 1.393, 18).rotation.x = 0.382 * i;
    orb(g, '#072e50', 2.057, -0.15, i * 1.114, 0.116);
    orb(g, cream, 2.1, -0.104, i * 1.2, 0.04);
  }
  for (let i = 0; i < 8; i++)
    orb(g, '#76bbb9', -2.61 + i * 0.52, 0.72 + Math.sin(i) * 0.18, 0.597 + i * 0.082, 0.123, 0.097, 0.119);
  fuse(g);
  return g;
}
function tree(p, i, random) {
  const g = group(p),
    h = 2.6 + random() * 2;
  if (i === 0 || i === 4) {
    cone(g, cedar, 0, h * 0.302, 0, 0.22, h * 0.66, 0.45);
    if (i === 0 && random() < 0.46) {
      for (let k = 0; k < 7; k++)
        gem(
          g,
          ['#4ba332', '#85c831', '#a9d935', '#57b53e'][k % 4],
          Math.cos(k * 2.4) * 0.789,
          h * 0.72 + k * 0.18,
          Math.sin(k * 2.4) * 0.773,
          1.244,
          1.067,
          1.24,
          1,
        );
    } else
      for (let k = 0; k < 3; k++) {
        cone(g, [pine, '#188163', '#449e60'][k], 0, h * (0.473 + 0.215 * k), 0, 1.323 - k * 0.22, h * 0.58);
        if (i === 4) cone(g, '#e7faff', 0, h * (0.543 + 0.215 * k), 0, 1.094 - k * 0.18, h * 0.517);
      }
  } else if (i === 1 || i === 3) {
    const jungle = i === 3,
      H = jungle ? h * 2 : h;
    for (let k = 0; k < 6; k++)
      cone(
        g,
        k % 2 ? '#97502f' : '#b56837',
        k * 0.098,
        (H * (k + 0.5)) / 6,
        0,
        jungle ? 0.49 : 0.22,
        H * 0.18,
        0.86,
      );
    for (let k = 0; k < 10; k++) {
      const a = group(g, 0.52, H, 0);
      a.rotation.y = k * 2.4;
      if (jungle)
        gem(
          a,
          ['#905124', '#b14e23', '#df761f', '#f89e23', '#e9c44e'][k % 5],
          1.378,
          k * 0.26 - 1.15,
          0,
          2.53,
          1.366,
          1.68,
          1,
        );
      else {
        const col = ['#208748', '#4eb833', '#98ce32'][k % 3];
        gem(a, col, 1.007, (k % 3) * 0.331 + 0.221, 0, 1.46, 0.176, 0.578, 1).rotation.z = 0.27;
        gem(a, col, 2.29, (k % 3) * 0.331 + 0.193, 0, 1.005, 0.117, 0.392, 1).rotation.z = -0.55;
      }
      if (k % 3 === 0) orb(a, jungle ? gold : cedar, 0.36, -0.299, 0, 0.239, 0.32, 0.26, 9);
      if (jungle && k % 2) rod(a, '#38613b', [2.328, 0, 0], [2.433, -3.9 + random(), 0], 0.055);
    }
  } else if (i === 2) {
    const c = ['#ff5954', '#ff866d', '#ae72ff', '#ffa331'][Math.floor(random() * 4)];
    for (let k = 0; k < 7; k++) {
      const a = group(g);
      a.rotation.y = k * 2.4;
      rod(a, c, [0, 0, 0], [0.807, 0.87, 0], 0.224, 0.82);
      const b = 1.139 + random() * 1.7;
      rod(a, c, [0.774, 0.804, 0], [1, b, 0], 0.181, 0.886);
      orb(a, c, 1, b, 0, 0.17, 0.216, 0.17, 7);
      rod(a, c, [0.875, b * 0.773, 0], [1.382, b * 0.83, 0], 0.108);
      rod(a, c, [1.382, b * 0.83, 0], [1.382, b * 0.83 + 0.41, 0], 0.105, 0.738);
    }
  } else {
    for (let j = 0; j < 6; j++) {
      const a = group(g);
      a.rotation.y = j * 2.4;
      const d = j === 0 ? 1 : 0.53 + random() * 0.34;
      a.rotation.z = j === 0 ? 0 : 0.39;
      cone(a, ['#3958b2', '#8c79e7', '#4084b6'][j % 3], 0, d * h * 0.45, 0, d * 0.61, d * h, 0.78, 5);
      cone(a, ['#59ffef', '#ffabeb', '#ffcd78'][j % 3], 0, d * h * 1.05, 0, d * 0.49, d * h * 0.25, 0, 5);
    }
  }
  fuse(g);
  return g;
}
export function daisy(p, x, y, z, s, c = cream) {
  const q = group(p, x, y, z);
  q.scale.setScalar(s);
  q.rotation.z = Math.sin(x * 75 + z) * 0.429;
  rod(q, pine, [0, 0, 0], [0, 0.492, 0], 0.019);
  gem(q, '#4aa12b', 0.087, 0.212, 0, 0.158, 0.051, 0.07).rotation.z = 0.508;
  const f = group(q, 0, 0.553, 0);
  f.rotation.x = -0.435;
  for (let i = 0; i < 6; i++) {
    const a = (PI * i) / 3;
    orb(f, c, 0.127 * Math.sin(a), 0.127 * Math.cos(a), 0, 0.084, 0.115, 0.056, 7).rotation.z = -a;
  }
  orb(f, '#ffae18', 0, 0, 0.033, 0.11, 0.109, 0.087, 9);
}
export function meadow(p, random) {
  const g = group(p);
  for (let k = 0; k < 320; k++) {
    const x = random() * 13 - 6.5,
      z = random() * 8 - 4,
      s = 0.08 + 0.28 * random();
    gem(
      g,
      ['#62b82f', '#87ce39', '#aedf38', '#409c30'][k % 4],
      x,
      0.03,
      z,
      s * 0.38,
      s,
      s * 0.29,
    ).rotation.z = random() - 0.5;
    if (k < 64) daisy(g, x, 0.014, z, 0.49 + random() * 0.56, [cream, cream, gold, '#ff8297'][k % 4]);
  }
  fuse(g);
  return g;
}
function motifs(i, random) {
  const g = group();
  // A recurring hand-painted wayside scene, 24 m long, mirrored on opposite banks.
  for (let n = 0; n < 32; n++) {
    const x = 4.69 + random() * 3,
      z = -12 + random() * 24,
      b = group(g, x, 0, z);
    if (i === 0 || i === 3) {
      for (let j = 0; j < 7; j++)
        gem(
          b,
          ['#459433', '#6db935', '#a7d537', '#3f9730'][j % 4],
          random() - 0.5,
          0.1,
          random() - 0.5,
          0.125,
          0.176 + random() * 0.41,
          0.087,
        ).rotation.z = random() - 0.5;
      if (n % 2) daisy(b, 0, 0, 0, 0.62 + random() * 0.846, [cream, gold, '#ff7780'][n % 3]);
    } else if (i === 1 || i === 2) {
      gem(b, i === 1 ? '#fff3c2' : '#106781', 0, -0.177, 0, 0.814, 0.21, 0.59);
      if (i === 2)
        for (let j = 0; j < 4; j++)
          gem(b, '#20ac85', 0.179 * j, 0.157, 0, 0.154, random() * 0.139 + 0.434, 0.123).rotation.z =
            0.28 - j * 0.2;
    } else if (n % 3) gem(b, i === 4 ? '#effaff' : '#6450b4', 0, -0.087, 0, 0.67, random() * 0.66, 0.521, 1);
  }
  if (i !== 2) {
    for (let j = 0; j < 6; j++) {
      const z = j * 4 - 12,
        x = 4.49;
      if (i === 0 || i === 3) {
        for (let k = 0; k < 2; k++)
          box(g, i === 0 ? '#ffeac3' : cedar, x, 0.34 + k * 0.38, z + 2, 0.099, 0.124, 4);
        box(g, i === 0 ? '#fff6e0' : cedar, x, 0.483, z, 0.217, 1.014, 0.217);
        cone(g, i === 0 ? red : gold, x, 1.061, z, 0.215, 0.184, 0.1, 4).rotation.y = PI / 4;
      } else {
        cone(g, i === 1 ? '#ad612e' : '#344971', x, 0.34, z, 0.126, 0.74, 0.85);
        cone(g, cream, x, 0.656, z, 0.138, 0.132, 1);
        if (i > 2) orb(g, gold, x, 0.876, z, 0.165, 0.25, 0.165, 8);
        tube(
          g,
          i === 1 ? cream : '#70dbfb',
          [
            [x, 0.608, z],
            [x, 0.396, z + 2],
            [x, 0.608, z + 4],
          ],
          0.036,
        );
      }
    }
  }
  if (i === 1) {
    rod(g, cedar, [6, 0, 1], [6, 2.513, 1], 0.055);
    for (let j = 0; j < 10; j++) {
      const slice = new T.Mesh(
        new T.CylinderGeometry(0.019, 1.733, 0.765, 2, 1, true, (j * PI) / 5, PI / 5),
        new T.MeshBasicMaterial({ color: j % 2 ? red : cream }),
      );
      slice.position.set(6, 2.464, 1);
      g.add(slice);
    }
    for (let j = 0; j < 2; j++)
      orb(g, j ? '#f16b2a' : '#2dc7d9', 5.6 + j * 0.61, 1.186, 3, 0.33, 1.33, 0.129, 12).rotation.z = 0.203;
  }
  if (i === 3 || i === 4 || i === 5) {
    const x = 5.02;
    cone(g, cedar, x, 1.97, 3, 0.113, 4, 0.872);
    box(g, cedar, x - 0.461, 3.85, 3, 1.469, 0.133, 0.145);
    for (let j = 0; j < 2; j++) cone(g, cedar, x - 0.91, 3.621 - j * 0.783, 3, 0.363, 0.129, 1);
    orb(g, '#ffbf46', x - 0.91, 3.249, 3, 0.352, 0.428, 0.345);
  }
  fuse(g);
  if (i > 2) glow(g, '#ff9525', 4.11, 3.24, 3.4, 3.8, 0.94);
  return g;
}
function harbor(p) {
  const g = group(p);
  cone(g, cedar, 0, 0.282, 0, 0.74, 0.714, 1.4, 9).scale.x = 2.3;
  rod(g, cream, [0, 0, 0], [0, 4.27, 0], 0.065);
  for (const a of [-1, 1]) {
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.lineTo(1.74 * a, 0);
    s.lineTo(0, a === 1 ? 2.66 : 3.36);
    s.closePath();
    const m = new T.Mesh(
      new T.ExtrudeGeometry(s, { depth: 0.062, bevelEnabled: false }),
      new T.MeshBasicMaterial({ color: a === 1 ? cream : red }),
    );
    m.position.y = 0.86;
    g.add(m);
  }
  fuse(g);
  return g;
}
export function landscape(scene, i) {
  const random = rng(7613 + i),
    c = chapters[i],
    g = group(scene),
    far = group(g),
    floaters = [],
    rotors = [],
    patches = [],
    woods = [];
  const hills = group(far);
  for (let j = 0; j < 22; j++) {
    const x = ((j % 11) - 5) * 13 + (j > 10 ? 6 : 0),
      z = j > 10 ? -72 : -55;
    const h = 4 + random() * 14 + (i === 4 ? 7 : 0);
    if (i === 4 || i === 5) {
      const m = group(hills, x, -3, z);
      m.rotation.z = (random() - 0.5) * 0.37;
      cone(m, c.hill, 0, h * 0.5, 0, 11, h, 0, 7);
      cone(m, i === 4 ? '#fffaff' : '#89d4e3', 0, h * 0.846, 0, 3.55, h * 0.319, 0, 7);
    } else {
      const height = i === 1 ? h * 0.274 : i === 0 ? h * 0.63 : h;
      gem(hills, c.hill, x, -2, z, 11, height, 10, 2);
      if (i === 0) gem(hills, '#8cc83c', x, -1, z + 14, 10, height * 0.57, 9, 2);
    }
  }
  fuse(hills);
  if (i === 0 || i === 1 || i === 4) {
    const clouds = group(far);
    for (let j = 0; j < 13; j++) {
      const x = ((j % 7) - 3) * 16 + random() * 12 - 6,
        y = 5 + random() * 15;
      for (let k = -3; k <= 3; k++) {
        const h = (1.2 + random() * 1.75) * (4 - Math.abs(k)) * 0.429;
        orb(
          clouds,
          k % 2 ? '#fffdf1' : '#fff8e8',
          x + 2.32 * k,
          y + h * 0.406,
          -44 - (j % 3) * 5,
          2.87,
          h,
          2.536,
          10,
        );
      }
    }
    fuse(clouds, flat);
  }
  if (i === 0 || i === 4) {
    for (const [x, y, z, s, col] of [
      [-11, 8, -19, 1.71, red],
      [9, 9, -28, 1.272, '#f49926'],
      [2.94, 6.4, -22, 0.812, '#14aea3'],
    ])
      floaters.push(balloon(far, x, y, z, s, col));
  }
  if (i === 1)
    for (let k = 0; k < 5; k++) {
      const boat = harbor(far);
      boat.position.set((k % 2 ? 1 : -1) * (11 + k * 3), -0.02, -7 - k * 7);
      boat.scale.setScalar(1.26);
      floaters.push(boat);
    }
  if (i === 2 || i === 5) {
    const w = whale(far, -4, 9, -25, 1.873);
    floaters.push(w);
    const school = group(far, 0, 5.7, -22);
    for (let j = 0; j < 42; j++) {
      let x = random() * 32 - 16,
        y = Math.sin(x * 0.366) * 2 + random() * 2,
        z = random() * 8;
      orb(school, j % 3 ? gold : '#fff98d', x, y, z, 0.341, 0.157, 0.111, 7);
      cone(school, red, x - 0.341, y, z, 0.162, 0.244).rotation.z = -PI / 2;
    }
    fuse(school);
    floaters.push(school);
  }
  // Strips of glancing light across the sea, sand ripples or the night lake.
  if ([1, 2, 5].includes(i)) {
    const water = group(g);
    for (let j = 0; j < 580; j++) {
      const side = j % 2 ? 1 : -1,
        x = side * (4.4 + random() * 39),
        z = 6 - random() * 64;
      const color = (
        i === 1
          ? ['#29d7cb', '#53edde', '#99fff2']
          : i === 2
            ? ['#167997', '#228da4', '#33a1ad']
            : ['#3f3993', '#5057ad', '#665ac8']
      )[j % 3];
      gem(water, color, x, -0.087, z, 0.34 + random() * 1.638, 0.021, 0.062 + random() * 0.27);
    }
    fuse(water);
    floaters.push(water);
    water.userData.lake = true;
  }
  const templates = Array.from({ length: 4 }, () => tree(null, i, random));
  for (let j = 0; j < 2; j++) {
    const pack = group(),
      a = motifs(i, random);
    pack.add(a);
    for (let n = 0; n < 10; n++) {
      const X = n < 3 ? 6.998 + random() * 2.51 : 11 + random() * 16;
      const m = templates[Math.floor(random() * 4)].clone();
      m.position.set(
        X,
        i === 1 && n > 2 ? -1.27 : -0.064,
        (n < 3 ? -9 + n * 8 : random() * 22 - 11) + random() * 1.44,
      );
      m.scale.setScalar((0.726 + random() * 0.69) * (n < 3 ? (i === 0 ? 0.84 : 1) : 1.53));
      m.rotation.y = random() * tau;
      if (i === 1 && n > 2) continue;
      pack.add(m);
    }
    // Woodland props share a static buffer. Keep only lantern glows translucent.
    const solids = group(pack);
    for (const m of pack.children.slice(1, -1)) solids.add(m);
    fuse(solids);
    const detail = group(pack);
    if (i !== 1) {
      for (let n = 0; n < 24; n++)
        gem(
          detail,
          i === 0 ? ['#6dbb30', '#a7d838', '#298850'][n % 3] : c.hill,
          6.714 + random() * 5,
          -0.11,
          random() * 24 - 12,
          1.487,
          random() * 1.444 + 0.31,
          1.433,
          1,
        );
    } else gem(detail, '#ffdf92', 7, -0.3, 0, 2.887, 0.53, 17, 2);
    fuse(detail);
    woods.push(pack);
  }
  for (let j = 0; j < 6; j++)
    for (const side of [-1, 1]) {
      const a = woods[(j + (side === 1 ? 1 : 0)) % 2].clone();
      a.scale.x = side;
      g.add(a);
      patches.push({ a, j });
    }
  if (i === 0 || i === 1) {
    for (const side of [-1, 1]) {
      const { g: m, rotor } = windmill(
        far,
        side * (i === 0 ? 8.56 : 10.85),
        0,
        side === 1 ? -27 : -34,
        side === 1 ? 1.78 : 1.81,
        i === 1,
      );
      m.rotation.y = -side * 0.357;
      rotors.push(rotor);
    }
  }
  return {
    g,
    update(d, t, home) {
      for (const { a, j } of patches) {
        a.position.z = 22 - ((j * 24 + 22 - (d % 144) + 144) % 144);
        a.visible = a.position.z < 21.9 && (!home || a.position.z < -25);
      }
      for (const rotor of rotors) rotor.rotation.z = t * 0.615 + 0.65;
      floaters.forEach((obj, k) => {
        if (obj.userData.lake) {
          obj.position.z = (d * 0.86 + t) % 8;
          obj.position.x = 0.26 * Math.sin(t * 1.36);
          return;
        }
        obj.userData.rest ??= obj.position.clone();
        const { x, y } = obj.userData.rest;
        obj.position.y = y + Math.sin(t * 0.697 + k * 2) * (i === 1 ? 0.135 : 0.541);
        obj.position.x = x + Math.sin(t * 0.174 + k) * (i === 2 || i === 5 ? 8 : 1.19);
        obj.rotation.z = 0.061 * Math.sin(t * 0.738 + k);
      });
      far.position.x = home ? Math.sin(t * 0.238) * 0.391 : Math.sin(d * 0.0073) * 2;
    },
  };
}
