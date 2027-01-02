import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
/** Đọc gói mô hình tự nung (tools/bake): JSON đầu tệp rồi tới các khối đã nén. */
export async function loadPack(url, stride, attrs) {
  await MeshoptDecoder.ready; const b = new Uint8Array(await (await fetch(url)).arrayBuffer()), n = new DataView(b.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = 4 + n, out = {};
  for (const m of head) { out[m.name] = { ...m, lods: m.lods.map((L) => { const V = new Uint8Array(L.n * stride), I = new Uint8Array(L.i * 4); MeshoptDecoder.decodeVertexBuffer(V, L.n, stride, b.subarray(o + L.v[0], o + L.v[0] + L.v[1])); MeshoptDecoder.decodeIndexBuffer(I, L.i, 4, b.subarray(o + L.x[0], o + L.x[0] + L.x[1])); const q = new Uint16Array(V.buffer), P = new Float32Array(L.n * 3), w = stride / 2; for (let i = 0; i < L.n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = L.lo[k] + q[i * w + k] * L.s; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const S8 = new THREE.InterleavedBuffer(new Int8Array(V.buffer), stride), U8 = new THREE.InterleavedBuffer(V, stride); void S8; attrs(g, V, L.n, stride, U8); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I.buffer), 1)); return g; }) }; }
  return out;
}
const pick = (V, n, st, off, k, T, norm) => { const a = new T(n * k), s = T === Int8Array ? new Int8Array(V.buffer) : V; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) a[i * k + j] = s[i * st + off + j]; return new THREE.BufferAttribute(a, k, norm); };
export const loadProps = () => loadPack('./models/props.bin', 20, (g, V, n, st) => { g.setAttribute('normal', pick(V, n, st, 8, 4, Int8Array, true)); g.setAttribute('aC', pick(V, n, st, 12, 4, Uint8Array, true)); g.setAttribute('aM', pick(V, n, st, 16, 4, Uint8Array, true)); });
const FOLK = ['an', 'moc', 'sau', 'tue', 'khai', 'nguyet', 'suong', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'];
const U16 = (V, n, st, off) => { const a = new Uint16Array(n * 2), q = new Uint16Array(V.buffer), w = st / 2, o = off / 2; for (let i = 0; i < n; i++) { a[i * 2] = q[i * w + o]; a[i * 2 + 1] = q[i * w + o + 1]; } return new THREE.BufferAttribute(a, 2, true); };
/** Nạp một người đã nung. */
export const loadOne = (f) => loadPack(`./models/ng/${f}.bin`, 48, (g, V, n, st) => { g.setAttribute('normal', pick(V, n, st, 8, 4, Int8Array, true)); g.setAttribute('uv', U16(V, n, st, 12)); g.setAttribute('aS', pick(V, n, st, 16, 4, Uint8Array, false)); g.setAttribute('skinIndex', pick(V, n, st, 20, 4, Uint8Array, false)); g.setAttribute('skinWeight', pick(V, n, st, 24, 4, Uint8Array, true)); g.setAttribute('aB', pick(V, n, st, 28, 4, Int8Array, true)); g.setAttribute('aO', pick(V, n, st, 32, 4, Int8Array, true)); g.setAttribute('aM', pick(V, n, st, 36, 4, Int8Array, true)); g.setAttribute('aY', pick(V, n, st, 40, 4, Int8Array, true)); g.setAttribute('aR', pick(V, n, st, 44, 4, Int8Array, true)); });
export const loadPeople = async () => Object.assign({}, ...(await Promise.all(FOLK.map(loadOne))));
/** Cử động ghi từ người thật, đã nung (tools/bake/motion). */
export const loadMotion = async () => (await fetch('./models/motion.bin')).arrayBuffer();
