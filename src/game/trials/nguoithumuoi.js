import { $t, ten } from '../../core/lang.js';
import * as THREE from 'three';
import { Trial } from '../trial.js';
import { Person, CAST } from '../../entities/person.js';
import { G, keepAlpha } from '../../gfx/globals.js';
import { WATER_Y } from '../../world/layout.js';
import { clamp, damp, turnTo } from '../../core/util.js';
const CX = 62, CZ = 371, R = 10.6, TOP = WATER_Y + 0.16, RV = 7.0, RD = 1.78, N = 8, NR = 20, PI = Math.PI, TIME = [15, 17, 15, 21];
const JADE = [0.40, 1.0, 0.80], GOLD = [1.25, 0.80, 0.30], PALE = [0.95, 1.05, 1.15];
/** Mười vòng tròn xếp quanh sàn nước. */
export const VONG = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2 + PI / 10; return { a, x: Math.sin(a) * RV, z: Math.cos(a) * RV }; });
/**
 * ♣10 «Người Thứ Mười» (trò tự nghĩ). Chín người trên một mặt nước mỏng, mười vòng tròn. Chuông đổ thì ai không đứng trong vòng đông nhất là tan biến, và không ai được nói.
 * Vòng nào có người thì tự ghi số người đứng trong đó, nhưng con số luôn thừa một: có một người không ai nhìn thấy, chỉ mặt nước là soi được.
 */
export class NguoiThuMuoi extends Trial {
  static info = { id: 'C10', suit: 'club', rank: 10, name: $t('Người Thứ Mười'), place: $t('Vịnh Kasumi'), at: [CX, CZ], R: R - 0.4, desk: [CX + 5, CZ - 22.4, 0.4], players: 9, time: $t('khoảng 1 phút rưỡi'), rules: [$t('Chuông đổ: ai không đứng trong vòng đông người nhất là tan biến.'), $t('Từ đầu tới cuối, không ai được nói.'), $t('Vòng có người thì tự ghi số người đứng trong đó.')], hint: $t('Không nói được thì hãy nhìn: nhìn nhau, nhìn con số, và nhìn xuống mặt nước.') };
  static stage(host) { const S = Object.create(NguoiThuMuoi.prototype); Object.assign(S, { host, g: host.g, meshes: [] }); S.rig(); S.glow(0); return S; }
  glow(k) { const on = k > 0.02; for (const m of this.meshes) m.visible = on; this.u.uK.value = k * 0.7; this.solid(on || this.host.cur); }
  solid(on) { if (this.host.nuoc10) for (const b of this.host.nuoc10) b.off = !on; }
  rig() {
    const g = this.g, col = g.col; this.lamp = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * PI * 2 + PI / 6, x = CX + Math.sin(a) * (R + 1.0), z = CZ + Math.cos(a) * (R + 1.0); this.prop('a_lamp', x, z, a, WATER_Y - 0.75); return [x, z]; }); this.host.nuoc10 ??= [col.cyl(CX, CZ, R, WATER_Y - 3, TOP), ...this.lamp.map(([x, z]) => col.cyl(x, z, 0.4, WATER_Y - 3, 3))]; this.solid(true);
    // bảng chữ số 1 → 12
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; { const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 768); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "700 232px 'Saira Condensed'"; for (let i = 0; i < 12; i++) c.fillText(String(i + 1), 128 + (i % 4) * 256, 140 + Math.floor(i / 4) * 256); } this.soT = new THREE.CanvasTexture(cv); this.soT.anisotropy = 8;
    this.u = { uK: { value: 0 }, uTime: G.uTime, uNight: G.uNight, uNoise: G.uNoise, uRefl: G.uRefl, uReflMat: G.uReflMat, uReflOn: G.uReflOn, uLite: G.uLite, uZenC: G.uZenC, uMidC: G.uMidC, tSo: { value: this.soT }, uV: { value: VONG.map(() => new THREE.Vector4(1, 0, 0, 0)) }, uRp: { value: Array.from({ length: NR }, () => new THREE.Vector4(0, 0, -99, 0)) }, uFt: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) }, uYaw: { value: new THREE.Vector2(0, -1) }, uGuong: { value: 1 } }; this.ri = 0;
    const m = new THREE.Mesh(new THREE.CircleGeometry(R, 96).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: this.u, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW; uniform float uK,uTime,uNight,uReflOn,uLite,uGuong; uniform sampler2D uNoise,uRefl,tSo; uniform mat4 uReflMat; uniform vec3 uZenC,uMidC,uFt[10]; uniform vec4 uV[10],uRp[${NR}]; uniform vec2 uYaw;
      float fW; float ln(float d,float w){ float f=fW; return 1.-smoothstep(w,w+max(f*1.4,.004),abs(d)); }
      void main(){ vec2 p=vW.xz-vec2(${CX.toFixed(1)},${CZ.toFixed(1)}); float r=length(p); if(uLite>.5) discard;
        // gợn nước: gió nhẹ và những vòng sóng nhỏ từ bước chân
        vec2 n=(vec2(texture2D(uNoise,p*.055+uTime*.010).r,texture2D(uNoise,p*.055+.4-uTime*.008).g)-.5)*.10+(vec2(texture2D(uNoise,p*.31-uTime*.022).b,texture2D(uNoise,p*.31+.6+uTime*.018).b)-.5)*.05; float cr=0.; for(int i=0;i<${NR};i++){ vec4 q=uRp[i]; float a=uTime-q.z; if(a<0.||a>3.) continue; vec2 e=p-q.xy; float d=length(e), Q=.10+a*.92, x=(d-Q)*8.5; float k=q.w*exp(-a*1.35)*exp(-x*x*.16)*smoothstep(0.,.10,a); float s=k*sin(x*1.9); n+=e/max(d,.02)*s*.55; cr+=max(s,0.); }
        vec3 V=normalize(cameraPosition-vW); vec2 pp=p+n*.55; fW=min(length(fwidth(p))*.75,.4);
        // đá đen dưới lớp nước mỏng
        float n1=texture2D(uNoise,pp*.10).r,n2=texture2D(uNoise,pp*.72).g,n3=texture2D(uNoise,pp*2.9).b; vec3 st=mix(vec3(.018,.026,.030),vec3(.042,.054,.060),n1*.6+n2*.4)*(.8+.4*n3); float jo=ln((.5-abs(fract(atan(pp.x,pp.y)*10./6.2831853)-.5))*r*.63,.008)*step(${(RV - RD).toFixed(2)},r); st*=1.-.5*jo; vec3 c=st*mix(vec3(1.7),vec3(.35,.42,.55),uNight)*(1.+uK*.7);
        for(int i=0;i<10;i++){ vec3 q=uFt[i]; if(q.z<.01) continue; float d=length(p-q.xy); c*=1.-q.z*(.55*exp(-d*d*16.)+.25*exp(-d*d*3.)); }
        vec3 em=vec3(0.); vec2 rt=vec2(-uYaw.y,uYaw.x);
        for(int i=0;i<10;i++){ vec4 q=uV[i]; float an=(float(i)+.5)*.6283185; vec2 b=vec2(sin(an),cos(an))*${RV.toFixed(1)}; vec2 e=pp-b; float d=length(e); if(d>${(RD * 2.6).toFixed(2)}) continue; vec3 t=mix(vec3(${JADE}),vec3(${GOLD.join()}),q.y); float pu=.90+.10*sin(uTime*1.7+float(i)*.9);
          em+=t*q.x*pu*(ln(d-${RD.toFixed(2)},.030)*1.0+ln(d-${(RD - 0.14).toFixed(2)},.007)*.6+smoothstep(${RD.toFixed(2)},.0,d)*(.035+.16*q.y)*step(d,${RD.toFixed(2)})+exp(-max(d-${RD.toFixed(2)},0.)*2.6)*step(${RD.toFixed(2)},d)*.10);
          if(q.z>.5&&q.w>.01){ vec2 s=vec2(dot(e,rt),-dot(e,uYaw))/2.55; if(max(abs(s.x),abs(s.y))<.5){ float k=q.z-1.; vec2 uv=(vec2(mod(k,4.),floor(k/4.))+s+.5)/vec2(4.,3.); float g=texture2D(tSo,vec2(uv.x,1.-uv.y)).r; em+=mix(vec3(.80,1.,.94),vec3(1.,.90,.66),q.y)*g*q.w*1.15; } em+=t*q.w*exp(-d*d*.9)*.10; } }
        c+=em*uK*(.86+.28*n2); c+=vec3(1.,.86,.60)*uK*ln(r-${(R - 0.5).toFixed(2)},.018)*.55;
        // mặt nước soi gương
        vec4 q=uReflMat*vec4(vW,1.); vec2 uv=q.xy/q.w+n*vec2(.42,.62)*mix(1.,.45,smoothstep(3.,14.,distance(cameraPosition,vW))); vec3 sk=mix(uMidC,uZenC,smoothstep(.0,.6,V.y)); vec3 rf=uReflOn>.5?texture2D(uRefl,clamp(uv,.002,.998)).rgb:sk; vec3 wn=normalize(vec3(-n.x*2.2,1.,-n.y*2.2)); float fr=mix(.20,.34,uGuong-1.)+.76*pow(1.-max(dot(V,wn),0.),3.4); c=mix(c,rf,clamp(fr,0.,.95)); c+=(mix(vec3(.9),vec3(.34,.46,.60),uNight)+vec3(1.,.84,.56)*uK*.5)*cr*.30;
        gl_FragColor=vec4(c,smoothstep(${R.toFixed(2)},${(R - 0.45).toFixed(2)},r)); }` })); keepAlpha(m.material); m.position.set(CX, TOP, CZ); m.renderOrder = 5; g.scene.add(m); this.meshes.push(m); this.san = m;
  }
  // ---------------------------------------------------------------- mặt nước
  /** Một vòng sóng nhỏ lan ra từ (x, z). */
  rip(x, z, a = 1) { const q = this.u.uRp.value[this.ri++ % NR]; q.set(x - CX, z - CZ, G.uTime.value, a); }
  /** Bước chân trên nước: tiếng lõm bõm và vòng sóng. */
  wet(f, vol = 1) { const o = f.body.onStep; (this.old ??= []).push([f.body, o]); f.body.onStep = () => { const s = Math.sin(f.yaw), c = Math.cos(f.yaw), k = (f.side10 = -(f.side10 || 1)) * 0.10; this.rip(f.pos.x + c * k + s * 0.08, f.pos.z - s * k + c * 0.08, 0.55 + Math.min(0.5, (f.speed || 0) * 0.12)); this.g.sound('step_wet', f.pos, 0.8 * vol); }; }
  bulbs() { const B = G.uBulb.value, k = this.den; this.lamp.forEach(([x, z], i) => B[i].set(x, z, 1, 0.52 * k)); B[6].set(CX - 2.4, CZ, 1, 0.16 * k + 0.03); B[7].set(CX + 2.4, CZ, 1, 0.16 * k + 0.03); G.uBulbY.value = TOP + 4.9; }
  feet() { const P = this.g.player, L = [{ pos: P.pos, body: P.body }, ...this.folk]; this.u.uFt.value.forEach((q, i) => { const f = L[i]; if (f && f.body.root.visible && f.alive !== false) q.set(f.pos.x - CX, f.pos.z - CZ, f.dying ? Math.max(0, 1 - f.dying) : 1); else q.z = 0; }); const d = this.g.camera.getWorldDirection(_d), l = Math.hypot(d.x, d.z) || 1; this.u.uYaw.value.set(d.x / l, d.z / l); }
  // ---------------------------------------------------------------- người không ai thấy
  /** Thân thể chỉ hiện trong ảnh phản chiếu (lớp 1), mắt thường không thấy. */
  shadow() { const b = new Person(CAST.suong, 0.4); this.g.scene.add(b.root); const s = { body: b, pos: new THREE.Vector3(CX, TOP, CZ + 1.6), yaw: PI, spin: { a: 0, v: 0 }, vel: 0, speed: 0, goal: null, name: '???', id: 'suong', seen: 0 }; b.mesh.castShadow = false; this.wet(s, 0.7); return s; }
  /** seen: 0 chỉ có trong nước, 1 hiện hẳn ra. */
  suong(dt) {
    const s = this.S, b = s.body, G0 = s.goal, p = s.pos; let sp = 0, want = null; if (G0) { const dx = G0.x - p.x, dz = G0.z - p.z, d = Math.hypot(dx, dz); if (d < 0.08) s.goal = null; else { sp = Math.min(G0.sp, 0.4 + d * 1.8); want = Math.atan2(dx, dz); } } s.speed += (sp - s.speed) * damp(6, dt); if (G0) { const dx = G0.x - p.x, dz = G0.z - p.z, d = Math.hypot(dx, dz) || 1, m = Math.min(d, s.speed * dt); p.x += dx / d * m; p.z += dz / d * m; } s.yaw = turnTo(s.spin, s.yaw, want ?? (s.face ? Math.atan2(s.face.x - p.x, s.face.z - p.z) : null), 8, dt); b.root.position.set(p.x, TOP, p.z); b.root.rotation.y = s.yaw; b.root.visible = true; b.setLod(Math.min(16, this.g.camera.position.distanceTo(p))); b.mesh.castShadow = s.seen > 0.5; if (s.seen > 0.01) b.mesh.layers.enable(0); else b.mesh.layers.disable(0); b.mesh.layers.enable(1); b.update(dt, s.speed, {}); const e = b.u.uEcho.value; e.set(...PALE, s.seen > 0.01 && s.seen < 1 ? 1 - s.seen * 0.55 : 0);
  }
  // ---------------------------------------------------------------- luật
  setup() {
    this.rig(); this.u.uK.value = 1; this.den = 1; this.light = 0.3; this.plane = TOP; const g = this.g, F = this.recruit(N), P = g.player; F.forEach((f, i) => { const a = (i + 1) / 9 * PI * 2, x = CX + Math.sin(a) * 2.6, z = CZ + Math.cos(a) * 2.6; Object.assign(f, { goal: null, pick: null, tdo: 0, said: 0 }); f.kick.set(0, 0, 0); f.vel.set(0, 0, 0); f.pos.set(x, TOP, z); f.yaw = a + PI; f.spin.v = 0; this.wet(f); }); P.put(CX, CZ + 2.6, TOP, PI); this.wet({ body: P.body, get pos() { return P.pos; }, get yaw() { return P.yaw; }, get speed() { return P.speed; } }); this.S = this.shadow(); this.no = VONG.map(() => ({ n: 0, k: 0, on: 1, vang: 0 })); this.bulbs(); this.draw(1);
  }
  begin() { this.lap = -1; this.order = ['vang', 'giong', this.r() < 0.5 ? 'le' : 'giong', 'toi']; this.g.sound('gong'); this.next(); }
  live() { return this.folk.filter((f) => !f.out); }
  count() { return this.live().length + 1; }
  next() {
    const g = this.g, K = this.order[++this.lap]; this.kind = K; this.rt = 0; this.ph = 'doc'; this.vang = K === 'vang' || K === 'le' ? Math.floor(this.r() * 10) : -1; this.no.forEach((q, i) => { q.on = K === 'toi' ? 0 : 1; q.vang = K === 'vang' ? +(i === this.vang) : K === 'le' ? +(i !== this.vang) : 0; });
    for (const f of this.live()) { f.pick = null; f.tdo = K === 'vang' || K === 'le' ? this.r.range(0.8, 3.2) : this.r.range(2, 6) + (1 - f.mind.trait.brave) * 2.5; f.said = 0; const a = this.r() * PI * 2; f.go(CX + Math.sin(a) * 2.2, CZ + Math.cos(a) * 2.2, 1.8, 0.3); } if (this.lap) g.sound('gong'); g.ui.toast({ vang: $t('Vòng một. Chỉ có một vòng màu vàng.'), giong: $t('Mười vòng giống hệt nhau. Hãy chọn cùng một vòng.'), le: $t('Chín vòng vàng, một vòng không. Vòng nào mới là vòng khác?'), toi: $t('Vòng cuối. Đèn tắt.') }[K], 3.2);
    this.dich = K === 'toi' ? Math.floor(this.r() * 10) : -1; this.S.tdo = K === 'toi' ? 1.6 : 99; if (K === 'toi') g.sound('lampoff'); this.mouth = this.lap === 0 && this.r() < 0.6 ? this.live().filter((f) => f.guest || !f.follow).sort((a, b) => a.mind.trait.sharp - b.mind.trait.sharp)[0] : null;
  }
  /** Đang đứng trong vòng nào. */
  at(p) { for (let i = 0; i < 10; i++) if (Math.hypot(p.x - CX - VONG[i].x, p.z - CZ - VONG[i].z) < RD) return i; return -1; }
  /** Số người trong từng vòng, tính cả người không ai thấy. */
  tally() { const L = Array(10).fill(0); for (const q of [this.g.player, ...this.live(), this.S]) { const i = this.at(q.pos); if (i >= 0) L[i]++; } return L; }
  spot(i, k) { const q = VONG[i], a = k * 2.399963, r = k ? 0.62 + 0.09 * k : 0; return [CX + q.x + Math.sin(a) * Math.min(1.32, r), CZ + q.z + Math.cos(a) * Math.min(1.32, r)]; }
  /** Chọn vòng: không nói được nên chỉ nhìn người khác, tin ai thì theo người đó. */
  choose(f) {
    const g = this.g, T = f.mind.trait; if (this.vang >= 0) return this.r() < 0.97 ? this.vang : Math.floor(this.r() * 10); const S = Array.from({ length: 10 }, (_, i) => -Math.hypot(VONG[i].x + CX - f.pos.x, VONG[i].z + CZ - f.pos.z) * 0.05 + this.r() * 0.35); for (const o of this.live()) if (o !== f && o.pick != null && o.pick >= 0) S[o.pick] += (0.45 + f.mind.trust(o.id) * 0.5) * (this.kind === 'toi' ? 0.25 : 1); const z = this.at(g.player.pos); if (z >= 0) S[z] += 0.5 + f.mind.trust('an') * 1.1; if (this.kind === 'toi' && this.no[this.dich].n > 0) S[this.dich] += this.no[this.dich].n > 1 ? 3 : T.brave > 0.5 || T.sharp > 0.6 ? 1.2 : -0.6; let b = 0; S.forEach((s, i) => { if (s > S[b]) b = i; }); return b;
  }
  npc(f, dt) {
    f.tdo -= dt; const left = TIME[this.lap] - this.rt; f.face = f.goal ? null : this.g.player.pos; if (f.tdo > 0) return; f.tdo = this.r.range(0.9, 1.7) + (left < 2 ? 9 : 0); const k = this.choose(f); if (k === f.pick) return; f.pick = k; const n = this.live().filter((o) => o !== f && o.pick === k).length + (this.at(this.g.player.pos) === k ? 1 : 0), [x, z] = this.spot(k, n + 1); f.go(x, z, 3.0 + f.mind.trait.brave * 0.8, 0.10);
  }
  draw(dt) { const L = this.tally(); this.no.forEach((q, i) => { if (L[i] !== q.n) { if (L[i] > q.n) this.g.sound('mark', null, 0.25); q.n = L[i]; } q.k += ((q.n ? 1 : 0) - q.k) * damp(9, dt); q.g = (q.g ?? q.on) + (Math.max(q.on, q.n ? 0.85 : 0) - (q.g ?? q.on)) * damp(5, dt); const v = this.u.uV.value[i]; v.set(q.g, v.y + (q.vang - v.y) * damp(7, dt), q.n || v.z, q.k); }); return L; }
  bell() {
    const g = this.g, L = this.tally(), m = Math.max(...L), w = L.indexOf(m); this.ph = 'chuong'; this.rt = 0; g.sound('gong'); for (const f of this.live()) if (this.at(f.pos) !== w) this.remove(f); const z = this.at(g.player.pos); if (z !== w) { g.vit.flash = 1; this.lost = true; g.ui.toast(z < 0 ? $t('Chuông đổ mà bạn không đứng trong vòng nào.') : $t`Vòng của bạn có ${L[z]} người. Vòng đông nhất có ${m}.`, 4); return this.end(false); } g.sound('mark'); const seen = this.live().filter((f) => this.at(f.pos) === w).length + 1; g.ui.toast($t`Bạn đếm được ${seen} người. Vòng tròn ghi số ${m}.`, 3.4);
  }
  aim() { return null; }
  fence(p, v) { const dx = p.x - CX, dz = p.z - CZ, d = Math.hypot(dx, dz), M = R - 0.7; if (d > M) { p.x = CX + dx / d * M; p.z = CZ + dz / d * M; const q = (v.x * dx + v.z * dz) / d; if (q > 0) { v.x -= dx / d * q; v.z -= dz / d * q; } } }
  tick(dt) {
    const g = this.g, P = g.player; this.rt += dt; this.den += ((this.kind === 'toi' && this.ph === 'doc' ? 0.05 : 1) - this.den) * damp(4, dt); this.light = 0.3 * this.den; this.bulbs(); this.feet(); this.suong(dt); const L = this.draw(dt);
    if (this.ph === 'chuong') { if (this.rt > 2.8) { if (this.lap >= 3) { this.ph = 'hien'; this.rt = 0; const a = P.yaw; this.S.goal = null; this.S.pos.set(clamp(P.pos.x + Math.sin(a) * 1.3, CX - 9, CX + 9), TOP, clamp(P.pos.z + Math.cos(a) * 1.3, CZ - 9, CZ + 9)); this.S.face = P.pos; g.sound('win', null, 0.6); } else this.next(); } return this.hud(0, 1, L); }
    if (this.ph === 'hien') { const S = this.S; S.seen = clamp(this.rt / 1.6); S.body.lookAt = _v.set(P.pos.x, TOP + 1.6, P.pos.z); if (this.rt > 1.5 && !S.said) { S.said = 1; g.ui.say(S, $t('Cuối cùng, bạn cũng nhìn thấy tôi.')); } if (this.rt < 2.4) g.fx.motes(S.pos, 2); if (this.rt > 4.6) return this.end(true); return this.hud(0, 1, L); }
    // người không ai thấy: đi theo đám đông, tới vòng cuối thì đi trước
    const S = this.S; S.tdo -= dt; const T = TIME[this.lap], left = T - this.rt; if (this.kind === 'toi') { if (S.tdo <= 0 && !S.dat) { S.dat = 1; const [x, z] = this.spot(this.dich, 0); S.goal = { x, z, sp: 2.4 }; } } else if (this.rt > 3) { let b = 0; L.forEach((n, i) => { if (n > L[b]) b = i; }); if (L[b] > 0 && this.at(S.pos) !== b && left > 1.2) { const [x, z] = this.spot(b, 8); S.goal = { x, z, sp: 3 }; } } S.face = P.pos;
    if (this.mouth && this.rt > 4.5 && !this.mouth.out) { const f = this.mouth; if (!f.said) { f.said = 1; g.ui.say(f, $t('Qua đây! Đứng hết vào đây!')); this.noiT = this.rt; } else if (this.rt > this.noiT + 1.1) { this.remove(f); g.ui.toast($t`${f.name} đã nói. Không ai được nói.`, 3); this.mouth = null; } }
    for (const f of this.live()) this.npc(f, dt); const s = Math.ceil(left); if (left < 5 && s !== this.lastS) { this.lastS = s; g.sound('tick', null, 1.4); } g.audio.tense = clamp((this.lap + this.rt / T) / 4); if (left <= 0) return this.bell(); this.hud(left, T, L);
  }
  hud(left, T, L) { const z = this.at(this.g.player.pos), m = Math.max(...L); this.g.ui.trial({ info: this.info, round: this.lap + 1, rounds: 4, time: this.ph === 'doc' ? clamp(left / T) : null, sec: Math.max(0, Math.ceil(left)), life: 1, max: 1, left: this.count(), note: this.ph === 'hien' ? $t('Có người đang đứng trước mặt bạn.') : z < 0 ? $t`Không được nói. Vòng đông nhất đang ghi số ${m}.` : $t`Vòng của bạn ghi số ${L[z]}. Vòng đông nhất ghi số ${m}.` }); }
  /** Bot: 'win' theo vòng vàng, theo đám đông, vòng cuối theo con số; 'lose' đứng giữa sàn. */
  bot(kind) { const P = this.g.player; if (kind === 'lose' || this.ph !== 'doc') { P.auto = null; return; } const L = this.tally(), z = this.at(P.pos); if (z >= 0) L[z]--; let k = this.vang >= 0 ? this.vang : this.kind === 'toi' && L[this.dich] ? this.dich : -1; if (k < 0) { k = 0; L.forEach((n, i) => { if (n > L[k]) k = i; }); if (!L[k]) k = z >= 0 ? z : this.kind === 'toi' ? -1 : 3; } if (k < 0) { P.auto = null; return; } const q = VONG[k]; P.auto = { x: CX + q.x * 0.9, z: CZ + q.z * 0.9, r: 0.3, sp: 1 }; }
  clear() {
    const g = this.g, P = g.player; P.auto = null; for (const [b, f] of this.old || []) b.onStep = f; this.old = null; for (const q of G.uBulb.value) q.set(0, 0, 0, 0); G.uBulbY.value = 4.7; g.audio.tense = 0; this.S?.body.dispose(); for (const f of this.folk) { f.face = null; f.pick = null; if (!f.out) f.pos.set(CX + 1 + this.folk.indexOf(f) * 0.9, 0.2, CZ - 23.4); } this.san.geometry.dispose(); this.san.material.dispose(); this.soT.dispose(); if (this.state === 'win' || !this.lost) { if (this.state !== 'enter' && this.state !== 'brief') P.put(CX + 3.2, CZ - 22.6, undefined, 0.4); this.solid(g.sky.night); } else this.host.later(5, () => this.host.cur?.info.id !== 'C10' && this.solid(g.sky.night));
  }
}
const _d = new THREE.Vector3(), _v = new THREE.Vector3(); void ten;
