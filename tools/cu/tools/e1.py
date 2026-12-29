import re,io
import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
def ed(f,subs):
    p=R+f; s=open(p,encoding='utf8').read()
    for a,b in subs:
        assert s.count(a)>=1,(f,a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
# ---------------- sky
p=R+'src/gfx/sky.js'; s=open(p,encoding='utf8').read()
i=s.index('// Bảng màu theo giờ'); j=s.index('].map((k) =>')
s=s[:i]+'''// Bảng màu theo giờ: trời xanh trong, chân trời trắng sữa; đêm xanh biển sâu với ánh băng.
const KEYS = [
  { h: 0, zen: 0x020a20, mid: 0x0a2350, hor: 0x1f5088, glow: 0x3a76b4, sun: 0xb8d4ff, sunI: 1.25, hs: 0x5c8ce0, hg: 0x2f6cb0, hi: 0.62, den: 0.42, night: 1, city: 0.2, exp: 1.08 },
  { h: 4.6, zen: 0x04102e, mid: 0x123468, hor: 0x2f669e, glow: 0x5a90c4, sun: 0xb8d4ff, sunI: 1.1, hs: 0x5c8ce0, hg: 0x2f6cb0, hi: 0.62, den: 0.5, night: 1, city: 0.18, exp: 1.05 },
  { h: 6.1, zen: 0x2558ac, mid: 0x78aee4, hor: 0xdce9f6, glow: 0xffe9cf, sun: 0xffe6cc, sunI: 2.6, hs: 0x9cc4f4, hg: 0x9fb8d4, hi: 0.8, den: 0.6, night: 0.42, city: 0.03, exp: 1.0 },
  { h: 8, zen: 0x1a62c8, mid: 0x5caef2, hor: 0xcfe7fa, glow: 0xf6fbff, sun: 0xfff3e0, sunI: 4.3, hs: 0x9ed0ff, hg: 0xb4cbe0, hi: 0.66, den: 0.36, night: 0, city: 0, exp: 0.94 },
  { h: 12.5, zen: 0x145ac4, mid: 0x4aa4f0, hor: 0xc4e3fa, glow: 0xf4faff, sun: 0xfff8ee, sunI: 4.7, hs: 0x9ed0ff, hg: 0xb4cbe0, hi: 0.66, den: 0.32, night: 0, city: 0, exp: 0.9 },
  { h: 16, zen: 0x1b60c4, mid: 0x5cacee, hor: 0xd2e8f8, glow: 0xfff4e2, sun: 0xfff0d8, sunI: 4.5, hs: 0x9cccfc, hg: 0xb4c8dc, hi: 0.66, den: 0.36, night: 0, city: 0, exp: 0.94 },
  { h: 17.7, zen: 0x1f56b0, mid: 0x74ace4, hor: 0xe6ecf4, glow: 0xffe4be, sun: 0xffe2b8, sunI: 4.2, hs: 0x8cbcf4, hg: 0xa8bcd6, hi: 0.68, den: 0.42, night: 0.16, city: 0.02, exp: 1.0 },
  { h: 18.6, zen: 0x12347e, mid: 0x4a80c8, hor: 0xb4cdec, glow: 0xffdcc0, sun: 0xffd8bc, sunI: 2.2, hs: 0x6c9ce8, hg: 0x6c98cc, hi: 0.66, den: 0.46, night: 0.66, city: 0.1, exp: 1.04 },
  { h: 19.6, zen: 0x051538, mid: 0x14407e, hor: 0x3a76b4, glow: 0x5c94cc, sun: 0xb8d4ff, sunI: 1.15, hs: 0x5c8ce0, hg: 0x2f6cb0, hi: 0.62, den: 0.46, night: 1, city: 0.18, exp: 1.06 },
  { h: 24, zen: 0x020a20, mid: 0x0a2350, hor: 0x1f5088, glow: 0x3a76b4, sun: 0xb8d4ff, sunI: 1.25, hs: 0x5c8ce0, hg: 0x2f6cb0, hi: 0.62, den: 0.42, night: 1, city: 0.2, exp: 1.08 },
'''+s[j:]
def r(a,b,n=1):
    global s; assert s.count(a)>=1,a[:90]; s=s.replace(a,b)
r('stc+=b*mix(vec3(.7,.85,1.),vec3(1.,.75,.6),h.x);','stc+=b*mix(vec3(.6,.82,1.),vec3(1.,.96,.88),h.x);')
r('neb*neb*vec3(1.1,.55,1.7)*.85','neb*neb*vec3(.45,.85,1.6)*.95')
r('vec3 pc1=mix(vec3(.95,.55,.45),vec3(.45,.35,.85),smoothstep(.35,.65,bn));','vec3 pc1=mix(vec3(.86,.93,1.),vec3(.26,.52,.92),smoothstep(.35,.65,bn));')
r('pc1=mix(pc1,vec3(1.,.85,.7),','pc1=mix(pc1,vec3(.96,.98,1.),')
r('rim*lit*vec3(.7,.6,1.)*.8','rim*lit*vec3(.6,.85,1.)*.8')
r('rcol=mix(vec3(1.,.78,.62),vec3(.72,.66,1.),q)','rcol=mix(vec3(1.,.98,.94),vec3(.55,.78,1.),q)')
r("oc+=step(.80,h11(floor(seg*420.)))*vec3(1.,.8,.55)","oc+=step(.80,h11(floor(seg*420.)))*vec3(.8,.93,1.)")
r('vec3 oc=mix(vec3(.36,.40,.52)*(.25+day*.9),vec3(.18,.2,.32),uNight);','vec3 oc=mix(vec3(.80,.88,.98)*(.25+day*.75),vec3(.16,.24,.40),uNight);')
r('mix(vec3(.05,.9,.65),vec3(.65,.2,1.),smoothstep(.2,.6,y))*uNight*.16','mix(vec3(.05,.85,.95),vec3(.18,.42,1.),smoothstep(.2,.6,y))*uNight*.2')
# mây trắng sạch + dãy núi xa
r('vec3 cs=mix(mix(uZen,uMid,.6)*.75,uFogA*.62,.4);','vec3 cs=mix(mix(uZen,uMid,.7),uFogA,mix(.62,.3,uNight));')
r('vec3 cl=mix(uFogB*1.15,vec3(1.)*max(uFogB.r,.2),day*.55);','vec3 cl=mix(uFogB*1.05,vec3(1.12),day*.7);')
r('  if(rd.y<0.) col=mix(atmo,atmo*.55,smoothstep(0.,-.3,rd.y));','''  // Hai lớp núi xa mờ dần vào chân trời
  if(uSimple<.5&&rd.y<.16){
    float az=atan(rd.x,rd.z)*.15915+.5, nB=smoothstep(.50,.30,abs(az-.5)); // chừa phía biển nam
    for(int i=0;i<2;i++){ float f=float(i); float n=texture2D(uNoise,vec2(az*(2.+f*2.)+f*.37,.21+f*.3)).r*.7+texture2D(uNoise,vec2(az*(9.+f*7.),.63+f*.2)).g*.22+texture2D(uNoise,vec2(az*31.,.13+f*.2)).b*.08;
      float hh=(smoothstep(.34,.72,n)*(.135-f*.055)+.012)*(1.-nB*.9)-.004; float ed=smoothstep(.0014,-.0014,rd.y-hh); vec3 mc=mix(mix(uMid,uZen,.35-f*.15),atmo,.45+f*.18+smoothstep(hh,-.01,rd.y)*.35); mc=mix(mc,vec3(1.)*max(uFogA.b,.1),smoothstep(.62,.98,rd.y/max(hh,.01))*step(.05,hh)*.4*(1.-f)*(1.-uNight*.6)); col=mix(col,mc,ed); }
  }
  if(rd.y<0.) col=mix(atmo,atmo*.72,smoothstep(0.,-.3,rd.y));''')
r('hue = [0.92, 0.52, 0.78, 0.08, 0.6][k % 5]','hue = [0.56, 0.52, 0.6, 0.55, 0.58][k % 5]')
r('m.material.color.copy(G.uFogA.value).multiplyScalar(0.42);','m.material.color.copy(G.uFogA.value).lerp(this.uni.uMid.value, (k % 3) * 0.3).multiplyScalar(0.86);')
r('_c.setHSL(hue, 0.95, 0.55), n * 0.9)','_c.setHSL(hue, 0.9, 0.62), n * 0.8)')
r('this.scene.environmentIntensity = lerp(0.72, 0.98, n);','this.scene.environmentIntensity = lerp(0.62, 0.95, n);')
r("const ext = alt < 40 ? 115 : alt < 120 ? 210 : 380;","const ext = alt < 40 ? 115 : alt < 120 ? 240 : 620;")
open(p,'w',encoding='utf8').write(s)
# ---------------- fog
ed('src/gfx/globals.js',[
 ('amt=max(amt,0.)+d*uFogP.z;','amt=max(amt,0.)+d*uFogP.z+pow(d*.00019,3.); // gần thì trong veo, chỉ tan vào chân trời ở rất xa'),
 ('vec3 city=mix(uFogC,uFogC.bgr*vec3(.55,.9,1.1),hue);','vec3 city=mix(uFogC,uFogC*vec3(.55,1.1,1.3),hue);'),
 ('return mix(uFogA,uFogB,clamp(pow(s,5.)*.75+pow(s,40.)*.25,0.,1.));','return mix(uFogA,uFogB,clamp(pow(s,6.)*.6+pow(s,40.)*.4,0.,1.));'),
])
# ---------------- grading + bloom
ed('src/gfx/pipeline.js',[
 ('float b=max(s.r,max(s.g,s.b)); float q=clamp(b-.72,0.,.6); q=q*q/2.4; s*=max(q,b-1.02)/max(b,1e-4);','float b=max(s.r,max(s.g,s.b)); float q=clamp(b-th,0.,.6); q=q*q/2.4; s*=max(q,b-th-.3)/max(b,1e-4);'),
 ('this.mPre = mat(`uniform sampler2D t; uniform vec2 px;','this.mPre = mat(`uniform sampler2D t; uniform vec2 px; uniform float th;'),
 ('// Grading: bóng ngả tím-lam, vùng sáng ngả hồng cam','// Grading: bóng ngả xanh, vùng sáng giữ trắng tinh'),
 ('col=mix(vec3(l),col,1.16-gray*1.1);','col=mix(vec3(l),col,1.2-gray*1.1);'),
 ('mix(vec3(-.004,.0,.018),vec3(.016,.003,-.010),smoothstep(0.,.75,l))','mix(vec3(-.006,.001,.014),vec3(-.004,.002,.008),smoothstep(0.,.75,l))'),
 ('col*=1.-smoothstep(.12,.62,r2)*.42;','col*=1.-smoothstep(.16,.66,r2)*.26;'),
 ('mix(vec3(1.,.4,.7),vec3(.3,.8,1.),float(i)/4.)','mix(vec3(.6,.8,1.),vec3(.3,.8,1.),float(i)/4.)'),
])
s=open(R+'src/gfx/pipeline.js',encoding='utf8').read()
a="{ t: { value: null }, px: { value: new THREE.Vector2() } });\n    this.mDown"; assert s.count(a)==1
s=s.replace(a,"{ t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.72 } });\n    this.mDown")
a="this.mPre.uniforms.t.value = tex;"; assert s.count(a)==1
s=s.replace(a,"this.mPre.uniforms.th.value = 1.5 - 0.76 * G.uNight.value; "+a)
open(R+'src/gfx/pipeline.js','w',encoding='utf8').write(s)
