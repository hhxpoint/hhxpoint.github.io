import * as T from '../vendor/three.module.js';
export const PI = Math.PI,
  tau = 2 * PI,
  v = (x, y, z) => new T.Vector3(x, y, z);
export const group = (p, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  p?.add(g);
  return g;
};
const cache = new Map(),
  mat = new Map();
function geo(id, build) {
  if (!cache.has(id)) cache.set(id, build());
  return cache.get(id);
}
export function material(c) {
  if (c.isMaterial) return c;
  if (!mat.has(c)) mat.set(c, new T.MeshLambertMaterial({ color: c }));
  return mat.get(c);
}
export function shape(p, g, c, x, y, z, w = 1, h = 1, d = 1) {
  const mesh = new T.Mesh(g, material(c));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  p.add(mesh);
  return mesh;
}
export const box = (p, c, x, y, z, w, h, d) =>
  shape(
    p,
    geo('box', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
export const orb = (p, c, x, y, z, w, h = w, d = w, n = 12) =>
  shape(
    p,
    geo('o' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.72))),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
export const gem = (p, c, x, y, z, w, h = w, d = w, n = 0) =>
  shape(
    p,
    geo('g' + n, () => new T.IcosahedronGeometry(1, n)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
export const cone = (p, c, x, y, z, w, h, t = 0, n = 9) =>
  shape(
    p,
    geo(`c${t}n${n}`, () => new T.CylinderGeometry(t, 1, 1, n)),
    c,
    x,
    y,
    z,
    w,
    h,
    w,
  );
export const ring = (p, c, x, y, z, r, w) =>
  shape(
    p,
    geo(`r${r}/${w}`, () => new T.TorusGeometry(r, w, 8, 36)),
    c,
    x,
    y,
    z,
  );
export function rod(p, c, a, b, r, t = 1, n = 8) {
  const start = v(...a),
    end = v(...b),
    mid = start.clone().lerp(end, 0.5),
    dir = end.sub(start);
  const m = cone(p, c, ...mid, r, dir.length(), t, n);
  m.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
  return m;
}
export function tube(p, c, points, r) {
  const curve = new T.CatmullRomCurve3(points.map((a) => v(...a)));
  return shape(p, new T.TubeGeometry(curve, 14, r, 7, false), c, 0, 0, 0);
}
export function star(p, c, x, y, z, r, n = 5) {
  const geom = geo('star' + n, () => {
    const s = new T.Shape();
    for (let i = 0; i < 2 * n; i++) {
      const angle = (i * PI) / n,
        a = i % 2 ? 0.48 : 1;
      s[i ? 'lineTo' : 'moveTo'](Math.sin(angle) * a, Math.cos(angle) * a);
    }
    s.closePath();
    return new T.ExtrudeGeometry(s, {
      depth: 0.23,
      bevelSegments: 2,
      bevelSize: 0.085,
      bevelThickness: 0.085,
    });
  });
  return shape(p, geom, c, x, y, z, r, r, r);
}
export const lit = new T.MeshLambertMaterial({ vertexColors: true });
export const flat = new T.MeshBasicMaterial({ vertexColors: true });
// Fuse a hand-built miniature into one indexed mesh. Local transforms remain on its parent.
export function fuse(g, mat = lit) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    m = new T.Matrix4(),
    n = new T.Matrix3(),
    point = v(),
    normal = v();
  let count = 0,
    indexCount = 0;
  const parts = [];
  g.traverse((a) => {
    if (a.isMesh) {
      parts.push(a);
      count += a.geometry.attributes.position.count;
      indexCount += a.geometry.index?.count ?? a.geometry.attributes.position.count;
    }
  });
  const ps = new Float32Array(count * 3),
    ns = new Float32Array(count * 3),
    cs = new Float32Array(count * 3),
    ix = count > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  let off = 0,
    i = 0;
  for (const a of parts) {
    const { position, normal: norm, color } = a.geometry.attributes,
      c = a.material.color;
    m.multiplyMatrices(inv, a.matrixWorld);
    n.getNormalMatrix(m);
    for (let j = 0; j < position.count; j++) {
      const k = (off + j) * 3;
      point.fromBufferAttribute(position, j).applyMatrix4(m).toArray(ps, k);
      normal.fromBufferAttribute(norm, j).applyNormalMatrix(n).toArray(ns, k);
      if (color) {
        cs[k] = color.getX(j) * c.r;
        cs[k + 1] = color.getY(j) * c.g;
        cs[k + 2] = color.getZ(j) * c.b;
      } else c.toArray(cs, k);
    }
    const idx = a.geometry.index;
    for (let j = 0; j < (idx?.count ?? position.count); j++) ix[i++] = off + (idx ? idx.array[j] : j);
    off += position.count;
  }
  const geo = new T.BufferGeometry();
  for (const [key, arr] of Object.entries({ position: ps, normal: ns, color: cs }))
    geo.setAttribute(key, new T.BufferAttribute(arr, 3));
  geo.setIndex(new T.BufferAttribute(ix, 1));
  g.clear();
  const mesh = new T.Mesh(geo, mat);
  g.add(mesh);
  return mesh;
}
let radial;
export function spot(p, c, x, y, z, w, h, opacity = 0.42) {
  if (!radial) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const ctx = cv.getContext('2d'),
      grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.48, '#ffffffa0');
    grad.addColorStop(1, '#ffffff00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    radial = new T.CanvasTexture(cv);
  }
  const m = new T.MeshBasicMaterial({ map: radial, color: c, transparent: true, opacity, depthWrite: false });
  const mesh = shape(
    p,
    geo('plane', () => new T.PlaneGeometry(1, 1)),
    m,
    x,
    y,
    z,
    w,
    h,
    1,
  );
  mesh.rotation.x = -PI / 2;
  return mesh;
}
export function glow(p, c, x, y, z, r, opacity) {
  const m = spot(p, c, x, y, z, r, r, opacity);
  m.rotation.x = 0;
  m.material.blending = T.AdditiveBlending;
  return m;
}
