import * as T from '../vendor/three.module.js';
import { PI, group, orb, ring, tube, star, cone, rod, spot, glow, fuse } from './kit.js';
import { clamp, width } from './run.js';
// 芽芽: a little wind drake. A split seedling, swept ears and apricot courier scarf.
export function dragon(scene) {
  const mint = '#4ed9ae',
    light = '#85edbe',
    teal = '#098883',
    deep = '#12525b',
    milk = '#fff3cc',
    ink = '#212237',
    peach = '#ff866a',
    orange = '#ff5524',
    gold = '#ffbd2c';
  const root = group(scene),
    floor = spot(root, '#14232b', 0, 0.022, 0, 2.65, 1.34, 0.53),
    lift = group(root),
    body = group(lift),
    head = group(body, 0, 1.65, 0);
  const base = group(body),
    skull = group(head),
    eyes = [],
    legs = [],
    arms = [],
    wings = [],
    horns = [];
  orb(base, mint, 0, 0.84, 0, 0.61, 0.68, 0.54, 28);
  orb(base, milk, 0, 0.77, 0.26, 0.51, 0.55, 0.35, 28);
  orb(skull, mint, 0, 0.08, 0, 0.881, 0.772, 0.745, 40);
  orb(skull, mint, 0, -0.104, 0.05, 0.926, 0.572, 0.732, 36);
  orb(skull, milk, 0, -0.245, 0.37, 0.776, 0.411, 0.48, 36);
  // Soft cheeks, two-tone frilled ears, enamel antlers and curled toes.
  for (const side of [-1, 1]) {
    const turn = (m, a) => {
      m.rotation.z = a * side;
      return m;
    };
    turn(orb(skull, teal, side * 0.9, 0.32, -0.09, 0.242, 0.477, 0.162, 22), -1.02);
    turn(orb(skull, light, side * 0.9, 0.33, -0.045, 0.213, 0.44, 0.163, 24), -1.02);
    turn(orb(skull, '#ffc77b', side * 0.97, 0.355, 0.046, 0.119, 0.303, 0.079, 20), -1.02);
    const horn = group(head, 0.503 * side, 0.571, -0.14);
    horns.push(horn);
    tube(
      horn,
      gold,
      [
        [0, 0, 0],
        [side * 0.054, 0.154, 0],
        [side * 0.135, 0.327, -0.093],
      ],
      0.103,
    );
    orb(horn, '#ffdc77', side * 0.137, 0.33, -0.093, 0.105, 0.118, 0.105, 16);
    tube(
      horn,
      '#ffcd47',
      [
        [side * 0.064, 0.137, -0.01],
        [side * 0.196, 0.154, -0.021],
        [side * 0.232, 0.219, -0.03],
      ],
      0.062,
    );
    orb(horn, '#ffcd47', side * 0.232, 0.219, -0.03, 0.062);
    fuse(horn);
    const eye = group(head, side * 0.385, 0.073, 0.668);
    eye.rotation.y = side * 0.423;
    eyes.push(eye);
    orb(eye, ink, 0, 0, 0, 0.129, 0.182, 0.068, 24);
    orb(eye, '#7e4c3f', 0, -0.071, 0.024, 0.096, 0.089, 0.039, 20);
    orb(eye, ink, 0, 0.017, 0.023, 0.107, 0.138, 0.058, 20);
    orb(eye, '#ffffff', -0.033, 0.066, 0.079, 0.044, 0.051, 0.019, 18);
    orb(eye, '#ffedcf', 0.043, -0.054, 0.075, 0.021);
    fuse(eye);
    const blush = orb(skull, peach, side * 0.593, -0.127, 0.613, 0.142, 0.074, 0.039, 24);
    blush.rotation.y = side * 0.68;
    for (let j = 0; j < 3; j++)
      orb(skull, '#ffdb8a', side * (0.582 + 0.049 * j), -0.121 + 0.016 * (j % 2), 0.663 - j * 0.037, 0.015);
    tube(
      skull,
      deep,
      [
        [side * 0.315, 0.352, 0.649],
        [side * 0.386, 0.379, 0.609],
        [side * 0.451, 0.36, 0.565],
      ],
      0.021,
    );
    orb(skull, deep, 0.11 * side, -0.17, 0.843, 0.026, 0.021, 0.012);
    const arm = group(body, 0.518 * side, 1.006, 0.012);
    arms.push(arm);
    orb(arm, mint, side * 0.072, -0.176, 0, 0.162, 0.312, 0.172, 24);
    orb(arm, light, side * 0.087, -0.371, 0.012, 0.167, 0.16, 0.181, 20);
    fuse(arm);
    const leg = group(body, side * 0.306, 0.465, 0.019);
    legs.push(leg);
    orb(leg, teal, 0, -0.118, 0, 0.211, 0.237, 0.228, 22);
    orb(leg, mint, 0, -0.266, 0.067, 0.232, 0.195, 0.308, 22);
    for (let j = -1; j < 2; j++)
      orb(leg, milk, j * 0.105, -0.296, 0.322 - Math.abs(j) * 0.03, 0.066, 0.074, 0.082, 16);
    fuse(leg);
    const wing = group(body, 0.376 * side, 1, -0.268);
    wings.push(wing);
    for (let j = 0; j < 3; j++)
      turn(
        orb(
          wing,
          [teal, '#73e7df', '#fcf5cd'][j],
          side * (0.305 - j * 0.036),
          0.146 - 0.164 * j,
          -0.045 * j,
          0.134,
          0.461 - 0.048 * j,
          0.087,
          18,
        ),
        -1.04 - j * 0.37,
      );
    fuse(wing);
  }
  orb(skull, '#552c36', 0, -0.35, 0.837, 0.137, 0.083, 0.025, 24);
  orb(skull, '#ff826a', 0, -0.389, 0.851, 0.085, 0.038, 0.015, 20);
  tube(
    skull,
    '#482739',
    [
      [-0.144, -0.296, 0.83],
      [0, -0.319, 0.854],
      [0.144, -0.296, 0.83],
    ],
    0.018,
  );
  for (let j = -1; j <= 1; j++)
    orb(
      skull,
      light,
      j * 0.13,
      0.48 + Math.abs(j) * 0.062,
      0.62 - Math.abs(j) * 0.061,
      0.046,
      j === 0 ? 0.072 : 0.043,
      0.021,
      16,
    );
  fuse(skull);
  fuse(base);
  const bud = group(head, 0, 0.79, 0);
  tube(
    bud,
    deep,
    [
      [0, 0, 0],
      [0.028, 0.142, 0],
      [0, 0.237, -0.016],
    ],
    0.032,
  );
  orb(bud, '#81c731', -0.142, 0.285, 0, 0.114, 0.227, 0.07, 22).rotation.z = 1.13;
  orb(bud, '#cbeb38', 0.132, 0.314, 0, 0.11, 0.215, 0.068, 22).rotation.z = -0.83;
  fuse(bud);
  const tail = group(body, 0, 0.62, -0.39);
  tube(
    tail,
    teal,
    [
      [0, 0, 0],
      [0.06, -0.187, -0.386],
      [0.17, -0.173, -0.735],
      [0.292, 0.035, -1.001],
    ],
    0.152,
  );
  orb(tail, mint, 0.27, 0.018, -0.97, 0.16, 0.213, 0.16);
  star(tail, gold, 0.297, 0.204, -1.076, 0.194, 4);
  fuse(tail);
  const scarf = group(body, 0, 1.139, 0);
  for (let j = 0; j < 2; j++) {
    const m = ring(scarf, j ? orange : '#dc3815', 0, j * 0.095, 0, 0.526, 0.107);
    m.rotation.x = PI / 2;
    m.scale.y = 0.97;
  }
  orb(scarf, orange, 0.529, 0.056, 0, 0.193, 0.17, 0.188);
  orb(scarf, gold, -0.127, 0.049, 0.608, 0.127, 0.128, 0.058);
  star(scarf, milk, -0.127, 0.059, 0.665, 0.086, 4);
  fuse(scarf);
  const silk = group(scarf, 0.537, 0, -0.052);
  for (let i = 0; i < 2; i++) {
    const blade = group(silk);
    blade.rotation.x = i ? -0.48 : 0.08;
    blade.rotation.y = i ? 0.27 : 0;
    tube(
      blade,
      i ? '#e43a0e' : orange,
      [
        [0, 0, 0],
        [0.224, 0.012, -0.421],
        [0.304, 0.081, -0.8],
        [0.431, 0.04, -1.147],
      ],
      0.111,
    );
    rod(blade, gold, [0.34, 0.077, -0.917], [0.37, 0.071, -0.993], 0.113);
  }
  fuse(silk);
  const pack = group(body, 0, 0.813, -0.498);
  orb(pack, '#904932', 0, 0, 0, 0.367, 0.34, 0.171, 18);
  orb(pack, '#e69443', 0, 0.02, -0.049, 0.344, 0.326, 0.151, 20);
  orb(pack, '#ba5a29', 0, 0.12, -0.113, 0.338, 0.161, 0.108, 20);
  star(pack, '#ffe18b', 0, 0.037, -0.223, 0.114);
  fuse(pack);
  const crown = group(head, 0, 1.327, 0);
  ring(crown, gold, 0, 0, 0, 0.513, 0.036).rotation.x = PI / 2;
  star(crown, milk, 0, 0.005, -0.492, 0.119, 4);
  fuse(crown);
  const bubble = orb(
    lift,
    new T.MeshBasicMaterial({ color: 0x81ffff, transparent: true, opacity: 0.11, depthWrite: false }),
    0,
    1.29,
    0,
    1.49,
    1.49,
    1.49,
    24,
  );
  const shield = ring(lift, '#99fff1', 0, 1.29, 0, 1.479, 0.021),
    burst = glow(lift, '#ffb237', 0, 1.25, 0.15, 4.8, 0.75);
  return {
    root,
    body,
    update(run, t, home, stage, dt, turn = 0) {
      const dash = !home && run.dash > 0,
        y = home ? 0 : run.y,
        slide = !home && run.slide > 0,
        step = t * (11 + stage * 0.63),
        swing = Math.sin(step),
        air = y > 0.02;
      const size = home ? 1 : 0.734 + stage * 0.059;
      const scale =
        home || run.time < 0.08 ? size : lift.scale.x + (size - lift.scale.x) * (1 - Math.exp(-6 * dt));
      lift.scale.setScalar(scale);
      lift.position.y = y + (home ? 0.036 * Math.sin(t * 2) : air ? 0 : Math.abs(swing) * 0.132);
      body.scale.y = slide
        ? 0.39
        : 1 + (home ? 0.014 * Math.sin(t * 2.8) : -0.091 * Math.sin((run.land / 0.19) * PI));
      body.scale.x = slide ? 1.16 : 1;
      body.rotation.y = home ? -0.38 + Math.sin(t * 0.68) * 0.113 : PI + turn;
      body.rotation.x = home ? -0.038 : slide ? 0.21 : dash ? 0.22 : 0.086;
      const lean = home ? 0 : clamp((run.lane - 1) * width - run.x, -1, 1);
      body.rotation.z = home ? 0.041 * Math.sin(t * 1.3) : lean * 0.235 + 0.037 * swing;
      head.rotation.z = home ? 0.091 + Math.sin(t * 1.6) * 0.058 : 0.036 * swing;
      head.rotation.y = home ? 0.071 * Math.sin(t * 1.3) : -0.15 * lean;
      head.rotation.x = home ? -0.083 + 0.046 * Math.cos(1.9 * t) : -0.12;
      head.scale.setScalar(1.03 - stage * 0.024);
      bud.rotation.z = 0.16 * Math.sin(t * (home ? 3 : 12));
      tail.rotation.y = Math.sin(t * (home ? 2 : 7)) * 0.43 - (home ? 0.97 : 0);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        horns[i].scale.setScalar(0.74 + stage * 0.109);
        eyes[i].scale.y = 0.09 + 0.91 * clamp((Math.abs(((t + 0.69) % 3.46) - 1.73) - 0.025) * 13);
        legs[i].rotation.x = home ? -0.063 : air ? s * 0.63 - 0.2 : slide ? -1.14 : s * swing * 0.924;
        arms[i].rotation.x = home ? -0.402 : air ? -0.46 : -s * swing * 0.91;
        arms[i].rotation.z =
          s * (home ? (i ? 1.99 + 0.38 * Math.sin(4 * t) : 0.46) : air || dash ? 1.316 : 0.364);
        wings[i].scale.setScalar(0.45 + 0.15 * stage);
        wings[i].rotation.y = s * (0.48 + 0.28 * Math.cos(t * (air ? 16 : 6)));
      }
      silk.rotation.x = 0.18 * Math.sin(t * 6) + (home ? -0.18 : 0.113);
      silk.rotation.y = home ? -0.918 : 0.13 * Math.sin(t * 5);
      crown.visible = stage === 5;
      crown.position.y = 1.347 + 0.041 * Math.sin(t * 3);
      pack.visible = stage >= 1;
      bubble.visible = shield.visible = !home && run.shield;
      burst.visible = dash;
      floor.material.opacity = 0.54 - y * 0.104;
      body.visible = home || run.immune <= 0 || Math.floor(t * 12) % 3 !== 0;
    },
  };
}
