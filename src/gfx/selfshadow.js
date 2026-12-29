// Bóng nét riêng cho người đứng gần: mỗi người một ô 1024² chỉ chứa chính họ, nên bóng tóc trên trán, cằm trên cổ mịn, không răng cưa.
import * as THREE from 'three';
const N = 4, _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _b = new THREE.Matrix4();
export class SelfShadow {
  constructor(r) { this.r = r; this.size = 0; this.cam = new THREE.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 4.6); this.want(1024); }
  /** Cỡ ô bóng theo mức đồ họa; 0 = tắt. */
  want(size) { if (size === this.size) return; this.size = size; this.rt?.dispose(); this.rt = null; if (!size) return; const t = new THREE.DepthTexture(size * 2, size * 2, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(size * 2, size * 2, { depthTexture: t, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); this.r.initRenderTarget(this.rt); }
  /** Chọn những người gần máy quay nhất rồi vẽ bóng của riêng từng người. */
  update(people, cam, sun) {
    const L = this.size && sun.y > 0.02 ? people.filter((p) => p.root.visible && p.root.parent && p.near < 9).sort((a, b) => a.near - b.near).slice(0, N) : []; for (const p of people) p.u.uSelfK.value = 0; if (!L.length) return; const r = this.r, old = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); this.rt.viewport.set(0, 0, this.size * 2, this.size * 2); this.rt.scissorTest = false; r.setRenderTarget(this.rt); r.clear(true, true, false); r.autoClear = false;
    L.forEach((p, i) => { const s = this.size, x = i % 2, y = i >> 1, c = this.cam; _c.copy(p.root.position); const hd = p.near < 2.1 && !p.fall, e = hd ? 0.56 : 1.12; if (hd) { p.b.Head.getWorldPosition(_c); _c.y -= 0.16; } else _c.y += 0.92; if (c.right !== e) { c.left = c.bottom = -e; c.right = c.top = e; c.updateProjectionMatrix(); } p.u.uSelfR.value = 0.0085 * 1.12 / e; c.position.copy(_c).addScaledVector(sun, 2.3); c.up.set(0, 1, 0); if (Math.abs(sun.y) > 0.98) c.up.set(0, 0, 1); c.lookAt(_c); c.updateMatrixWorld(); this.rt.viewport.set(x * s, y * s, s, s); r.setRenderTarget(this.rt); const m = p.mesh, old = m.material; m.material = p.dep; p.root.updateMatrixWorld(true); r.render(m, c); m.material = old; _b.set(0.25, 0, 0, 0.25 + x * 0.5, 0, 0.25, 0, 0.25 + y * 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); p.u.uSelfM.value.multiplyMatrices(_b, _m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); p.u.uSelfK.value = 1; p.u.uSelf.value = this.rt.depthTexture; });
    r.autoClear = ac; r.shadowMap.autoUpdate = sh; r.setRenderTarget(old);
  }
}
