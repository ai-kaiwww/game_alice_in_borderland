import * as THREE from 'three';
import { G, GLSL_COMMON } from './globals.js';
import { Clouds } from './clouds.js';
import { lerp, clamp } from '../core/util.js';

// Màu trời theo giờ. Ngày trong và ấm, đêm rất tối vì thành phố không còn điện.
const KEYS = [
  { h: 0, zen: 0x03060f, mid: 0x081222, hor: 0x122238, glow: 0x1c3048, sun: 0xa8c4f0, sunI: 1.15, hs: 0x3a5278, hg: 0x1c2832, hi: 0.7, den: 0.5, night: 1, exp: 1.81 },
  { h: 4.6, zen: 0x060c1c, mid: 0x142640, hor: 0x2c4660, glow: 0x4c6278, sun: 0x9cb8e4, sunI: 1.15, hs: 0x445c80, hg: 0x222e36, hi: 0.7, den: 0.8, night: 0.96, exp: 1.78 },
  { h: 6.0, zen: 0x3b5f88, mid: 0x86a4b8, hor: 0xd8b48e, glow: 0xffae68, sun: 0xffbc84, sunI: 2.4, hs: 0x98b4d0, hg: 0x8a8470, hi: 1.08, den: 1.25, night: 0.3, exp: 1.31 },
  { h: 7.6, zen: 0x2f66a4, mid: 0x7fb0d6, hor: 0xc0d2dc, glow: 0xffdcac, sun: 0xffe0b2, sunI: 5.0, hs: 0xb4d0ec, hg: 0xa8a488, hi: 1.29, den: 0.75, night: 0, exp: 1.23 },
  { h: 12.5, zen: 0x265c9e, mid: 0x6ca4d6, hor: 0xb8d2e2, glow: 0xeef2ec, sun: 0xffefd2, sunI: 5.6, hs: 0xbcd8f2, hg: 0xb0ac90, hi: 1.35, den: 0.5, night: 0, exp: 1.17 },
  { h: 16, zen: 0x2f649e, mid: 0x7aaad0, hor: 0xc2d2d8, glow: 0xffdfb4, sun: 0xffe2b6, sunI: 5.3, hs: 0xb8d2ea, hg: 0xb0a888, hi: 1.29, den: 0.6, night: 0, exp: 1.21 },
  { h: 17.7, zen: 0x3b5a88, mid: 0x809cb8, hor: 0xdcb48e, glow: 0xffa65c, sun: 0xffb87a, sunI: 3.9, hs: 0xa4bcd8, hg: 0x9c8c74, hi: 1.17, den: 0.95, night: 0.06, exp: 1.26 },
  { h: 18.7, zen: 0x142a54, mid: 0x46628a, hor: 0xa88a88, glow: 0xee9668, sun: 0xf0a884, sunI: 1.5, hs: 0x6c88b4, hg: 0x585850, hi: 0.52, den: 0.8, night: 0.55, exp: 1.48 },
  { h: 19.7, zen: 0x040916, mid: 0x0c1a30, hor: 0x1c3048, glow: 0x2a4058, sun: 0xa8c4f0, sunI: 1.15, hs: 0x3c547c, hg: 0x1e2a34, hi: 0.7, den: 0.55, night: 1, exp: 1.81 },
  { h: 24, zen: 0x03060f, mid: 0x081222, hor: 0x122238, glow: 0x1c3048, sun: 0xa8c4f0, sunI: 1.15, hs: 0x3a5278, hg: 0x1c2832, hi: 0.7, den: 0.5, night: 1, exp: 1.81 },
].map((k) => { for (const c of ['zen', 'mid', 'hor', 'glow', 'sun', 'hs', 'hg']) k[c] = new THREE.Color(k[c]); return k; });

const SKY_FRAG = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform vec3 uZen, uMid, uSunCol, uSunReal;
uniform float uStars, uCloud, uSimple, uRing, uCld1, uQ; uniform sampler2D uCl0, uCl1;
${GLSL_COMMON}
// đọc ảnh mây mượt bậc ba: phóng to không lộ ô vuông
vec4 cl3(sampler2D t,vec2 uv){ vec2 z=vec2(textureSize(t,0)), p=uv*z-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, g0=w0+w1, g1=w2+w3, a=(i+.5-1.+w1/g0)/z, b=(i+.5+1.+w3/g1)/z; b.y=min(b.y,1.-.5/z.y); return (textureLod(t,vec2(a.x,a.y),0.)*g0.x+textureLod(t,vec2(b.x,a.y),0.)*g1.x)*g0.y+(textureLod(t,vec2(a.x,b.y),0.)*g0.x+textureLod(t,vec2(b.x,b.y),0.)*g1.x)*g1.y; }
void main(){
  vec3 rd=normalize(vDir); float y=max(rd.y,0.); vec3 atmo=atmoColor(rd);
  vec3 col=mix(uMid,uZen,1.-exp(-max(y-.06,0.)*2.7)); col=mix(col,atmo,exp(-y*7.5));
  float s=max(dot(rd,uSunDir),0.), day=1.-uNight;
  col+=uFogB*(pow(s,6.)*.06+pow(s,36.)*.17+pow(s,320.)*.80)*day;
  if(uSimple<.5){
    float sr=max(dot(rd,uSunReal),0.); col+=uSunCol*smoothstep(.99955,.99975,sr)*22.*smoothstep(-.05,.02,uSunReal.y);
    // Sao: đêm không đèn nên thấy cả dải sáng ngang trời
    if(uStars>.01){ vec3 a=abs(rd); vec2 sp; float face; if(a.y>a.x&&a.y>a.z){sp=rd.xz/a.y;face=1.;} else if(a.x>a.z){sp=rd.yz/a.x;face=2.;} else {sp=rd.xy/a.z;face=3.;}
      vec3 stc=vec3(0.); for(int i=0;i<3;i++){ float sc=i==0?60.:i==1?130.:280.; vec2 g=sp*sc,id=floor(g); vec3 h=h23(id+face*71.+float(i)*37.); vec2 o=fract(g)-.5-(h.xy-.5)*.7; stc+=step(.88,h.z)*smoothstep(i==0?.055:.085,.0,length(o))*(.75+.25*sin(uTime*(1.+h.x*2.)+h.y*40.))*pow((h.z-.88)*8.33,3.)*(i==0?2.6:2.2)*mix(vec3(.72,.85,1.),vec3(1.,.93,.82),h.x); }
      vec3 bn=normalize(vec3(.62,.42,-.55)), b1=normalize(cross(bn,vec3(0.,1.,0.))), b2=cross(bn,b1); float bd=dot(rd,bn), ba=atan(dot(rd,b1),dot(rd,b2))*.1591549; float band=exp(-bd*bd*11.); /* toạ độ dọc theo dải Ngân Hà, liền mạch quanh cả vòm trời */ float n1=textureLod(uNoise,vec2(ba*2.,bd*.30),0.).r,n2=textureLod(uNoise,vec2(ba*5.,bd*.85)+.3,0.).g,n3=textureLod(uNoise,vec2(ba*16.,bd*2.6),0.).b; float dust=smoothstep(.42,.62,textureLod(uNoise,vec2(ba*3.,bd*.52)+.7,0.).g);
      stc=stc*(1.+band*1.4)+band*(n1*n2*.9+n3*.12)*(1.-dust*.75)*mix(vec3(.30,.36,.52),vec3(.62,.50,.42),n2)*.62; col+=stc*uStars*smoothstep(.0,.3,y); }
    // Trăng
    vec3 mc=normalize(vec3(-.45,.66,-.6)); float mb=dot(rd,mc); float md=mb*mb-1.+.021*.021; if(md>0.&&mb>0.){ vec3 n=(rd*(mb-sqrt(md))-mc)/.021; float l=clamp(dot(n,normalize(vec3(.7,.35,.55)))*1.3,0.,1.); float cr=texture2D(uNoise,n.xy*.35+.4).r; col=mix(col,vec3(.95,.94,.88)*(.03+l*(.65+cr*.6))*mix(.5,1.6,uNight),mix(.25,1.,uNight)); } col+=vec3(.5,.6,.8)*pow(max(mb,0.),260.)*.25*uNight;
    // Vành: vòng sáng mảnh bị đứt vài đoạn, treo nghiêng trên thành phố
    vec3 ax=normalize(vec3(.16,.93,-.32)); float cd=dot(rd,ax); vec3 rp=normalize(rd-ax*cd+1e-5), e1=normalize(cross(ax,vec3(0.,0.,1.))), e2=cross(ax,e1); float az=atan(dot(rp,e1),dot(rp,e2))*.1591549+.5; float an=acos(clamp(cd,-1.,1.)); float R=.92;
    float seg=floor(az*28.), q=fract(az*28.); float gap=step(.13,h11(seg+3.))*smoothstep(.0,.012,q)*smoothstep(1.,.988,q); float w=.0036+.0022*h11(seg*1.7), dr=an-R-(h11(seg*3.3)-.5)*.005; float body=smoothstep(w,w-.0011,abs(dr))*gap; float inner=smoothstep(.0011,.0003,abs(dr+w*1.9))*step(.35,h11(seg*5.1))*gap;
    float lit=.45+.55*max(dot(normalize(e1*dot(rp,e1)+e2*dot(rp,e2)),uSunDir),0.); vec3 rc=mix(vec3(.90,.93,.96)*lit*(uMidC+.55),vec3(.035,.045,.06),uNight); float pan=step(.08,fract(q*9.)); rc*=.75+.25*pan;
    rc+=uNight*vec3(.75,.86,1.)*(step(.93,h11(floor(az*28.*36.)))*step(abs(dr),w*.35)*2.2+exp(-pow(abs(dr/.0012),2.))*.10); rc=mix(rc,vec3(1.75,1.20,.52)*uQ,uRing*(.35+.65*exp(-pow(abs(dr/.0016),2.))));
    float vis=smoothstep(.02,.16,y)*mix(.72,1.,uNight); col=mix(col,rc,body*vis); col+=inner*vis*mix(vec3(.5),vec3(.25,.32,.42),uNight)*.5; { float rg=uRing*exp(-abs(dr)*64.)*vis; col=mix(col,vec3(.95,.62,.24)*uQ,rg*.62)+vec3(1.,.66,.28)*rg*.12*uQ; }
  }
  // Mây khối đã dựng sẵn trên vòm trời
  if(rd.y>.0){ vec2 cu=vec2(atan(rd.x,-rd.z)*.15915494+.5,sqrt(rd.y)); vec2 wz=uSimple<.5?(texture2D(uNoise,cu*vec2(41.,17.)).rb-.5)*.0011+(texture2D(uNoise,cu*vec2(133.,53.)).rb-.5)*.0005:vec2(0.); cu.y=clamp(cu.y+wz.y*2.4,0.,.9995); cu.x+=wz.x; vec4 c0=uSimple>.5?textureLod(uCl0,cu,0.):cl3(uCl0,cu), c1=uCld1<.004?c0:uSimple>.5?textureLod(uCl1,cu,0.):cl3(uCl1,cu); vec4 c=mix(c0,c1,uCld1); if(uSimple>.5) c.rgb*=mix(2.8,2.4,uNight); col=col*c.a+c.rgb; }
  if(rd.y<0.) col=atmo;
  gl_FragColor=vec4(max(col,0.),0.);
}`;

/** Bầu trời, mặt trời, mặt trăng và Vành. */
export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.clouds = new Clouds(renderer); this.hour = 9; this.cloud = 0.42; this.ring = 0; this.speed = 24 / (15 * 60); // một ngày trong game = 15 phút thật
    const uni = (this.uni = { ...G, uZen: G.uZenC, uMid: G.uMidC, uSunCol: { value: new THREE.Color() }, uSunReal: { value: new THREE.Vector3() }, uStars: { value: 0 }, uCloud: { value: 0.3 }, uSimple: { value: 0 }, uRing: { value: 0 } });
    const mk = (simple) => new THREE.ShaderMaterial({ uniforms: { ...uni, uSimple: { value: simple } }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: `varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`, fragmentShader: SKY_FRAG });
    this.dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), mk(0)); this.dome.frustumCulled = false; this.dome.renderOrder = 1000; this.dome.layers.enable(1); scene.add(this.dome);
    this.envScene = new THREE.Scene(); const ed = new THREE.Mesh(new THREE.IcosahedronGeometry(50, 3), mk(1)); ed.frustumCulled = false; this.envScene.add(ed); this.envCity = [];
    const bg = new THREE.BoxGeometry(1, 1, 1); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = 26 + (i % 5) * 2, h = 5 + ((i * 7919) % 15), m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ fog: false })); m.position.set(Math.cos(a) * r, h / 2 - 3, Math.sin(a) * r); m.scale.set(2.6, h, 2.6); m.lookAt(0, h / 2 - 3, 0); m.userData.k = i; this.envScene.add(m); this.envCity.push(m); }
    const fl = new THREE.Mesh(new THREE.CircleGeometry(45, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false })); fl.position.y = -3; this.envScene.add(fl); this.envFloor = fl;
    this.pmrem = new THREE.PMREMGenerator(renderer); this.envRT = null; this.envHour = -99;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(2048, 2048); sh.camera.near = 10; sh.camera.far = 900; sh.bias = -0.0004; sh.normalBias = 0.1; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(this.hemi); this.sun.layers.enable(1); this.hemi.layers.enable(1); /* lớp 1: ảnh phản chiếu dưới nước cũng phải có nắng */ scene.fog = new THREE.FogExp2(0xffffff, 0.001); this.exposure = 1; this.shadowExtent = 0; this.apply(true);
  }
  get night() { return this.hour > 18.7 || this.hour < 5.4; }

  apply(force) {
    const h = this.hour; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++; const a = KEYS[i], b = KEYS[i + 1], t = clamp((h - a.h) / (b.h - a.h)), f = (k) => lerp(a[k], b[k], t), c = (k, o) => o.copy(a[k]).lerp(b[k], t);
    c('zen', this.uni.uZen.value); c('mid', this.uni.uMid.value); c('hor', G.uFogA.value); c('glow', G.uFogB.value); c('sun', this.uni.uSunCol.value); G.uNight.value = clamp(f('night')); G.uFogP.value.set(0.00046 * f('den'), 0.014, 0.00007 * f('den'), 0);
    const ang = ((h - 6) / 12) * Math.PI, el = Math.sin(ang), sr = this.uni.uSunReal.value.set(Math.cos(ang) * 0.78, el * 0.80, 0.40 + 0.22 * (1 - Math.abs(el))).normalize(), day = h > 5.5 && h < 19.0, L = G.uSunDir.value;
    if (day) { L.copy(sr); if (L.y < 0.12) { L.y = 0.12; L.normalize(); } } else L.set(-0.45, 0.66, -0.6).normalize();
    this.sun.color.copy(this.uni.uSunCol.value); let si = f('sunI'); si *= Math.min(1, Math.abs(h - 5.5) / 0.35, Math.abs(h - 19.0) / 0.35); si *= lerp(1.42, 1, G.uNight.value); this.sun.intensity = si; G.uSunLit.value.copy(this.sun.color).multiplyScalar(si); G.uBounce.value.copy(G.uSunLit.value).multiplyScalar(0.26).multiply(_w);
    c('hs', this.hemi.color); c('hg', this.hemi.groundColor); this.hemi.intensity = f('hi') * lerp(0.48, 1.15, G.uNight.value); this.exposure = f('exp'); this.uni.uStars.value = clamp((f('night') - 0.45) * 1.9); this.uni.uCloud.value = this.cloud; this.uni.uRing.value = this.ring;
    if (force) this.clouds.update(0, true); let dh = Math.abs(h - this.envHour); dh = Math.min(dh, 24 - dh); if (force || dh > 0.25) this.updateEnv(); this.light?.update(force);
  }
  updateEnv() {
    this.envHour = this.hour; const n = G.uNight.value; for (const m of this.envCity) { const k = m.userData.k; m.material.color.copy(G.uFogA.value).lerp(_c.setHex([0x8a8e80, 0x6c7a62, 0x9a988a, 0x56684a][k % 4]).multiplyScalar(lerp(1, 0.06, n)), 0.62).multiplyScalar(0.8); } this.envFloor.material.color.setHex(0x6a6c58).multiplyScalar(lerp(0.7, 0.03, n));
    const old = this.envRT; this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = lerp(0.41, 0.98, n); old?.dispose();
  }
  update(dt, focus, camera) {
    this.hour = (this.hour + dt * this.speed) % 24; this.apply(false); this.clouds.update(1 / 60, false);
    // Bản đồ bóng bám người chơi, khoá theo điểm ảnh để bóng không rung
    const alt = Math.max(0, camera.position.y), ext = alt < 26 ? 62 : alt < 70 ? 130 : 230, sc = this.sun.shadow.camera; if (ext !== this.shadowExtent) { this.shadowExtent = ext; sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); this.sun.shadow.normalBias = ext * 0.0022; }
    const L = G.uSunDir.value, tx = (ext * 2) / this.sun.shadow.mapSize.x; _f.set(0, 0, -1).applyQuaternion(camera.quaternion); _f.y = 0; _f.normalize().multiplyScalar(ext * 0.5); _p.copy(focus).add(_f); _p.y = Math.max(0, focus.y - 20); _r.set(L.z, 0, -L.x).normalize(); _u.crossVectors(L, _r);
    const pr = Math.round(_p.dot(_r) / tx) * tx, pu = Math.round(_p.dot(_u) / tx) * tx, pl = _p.dot(L); _p.set(0, 0, 0).addScaledVector(_r, pr).addScaledVector(_u, pu).addScaledVector(L, pl); this.sun.target.position.copy(_p); this.sun.position.copy(_p).addScaledVector(L, 420);
  }
}
const _w = new THREE.Color(1, 0.96, 0.86), _c = new THREE.Color(), _p = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
