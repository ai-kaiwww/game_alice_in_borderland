import re
import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
def ed(f,subs):
    p=R+f; s=open(p,encoding='utf8').read()
    for a,b in subs:
        assert s.count(a)>=1,(f,s.count(a),a[:100]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
ed('src/world/grand.js',[
 ("float a=(e*.8+ch*.75)*smoothstep(900.,220.,d)*smoothstep(3.,16.,abs(vV.y)+d*.12);","float a=(e*.55+ch*.6)*smoothstep(300.,70.,d)*smoothstep(46.,14.,abs(vV.y))*smoothstep(3.,16.,abs(vV.y)+d*.12);"),
])
ed('src/gfx/sky.js',[("exp: 1.12 }","exp: 0.98 }"),("exp: 1.08 },\n  { h: 16","exp: 0.95 },\n  { h: 16"),("exp: 1.14 }","exp: 1.02 }"),
 ("hs: 0x5c8ce0, hg: 0x2f6cb0, hi: 0.62","hs: 0x6a8cd0, hg: 0x3a6498, hi: 0.44"),("sun: 0xb8d4ff, sunI: 1.25","sun: 0xc8dcff, sunI: 1.0"),
 ("lerp(0.5, 0.95, n)","lerp(0.5, 0.7, n)")])
ed('src/gfx/materials.js',[
 ("vec3 tone=mix(warm,cool,smoothstep(.22,.5,hr.y)); tone=mix(tone,vec3(.92,.97,1.),step(.8,hr.y));","vec3 tone=mix(warm,cool,smoothstep(.40,.56,hr.y)); tone=mix(tone,vec3(.92,.97,1.),step(.72,hr.y));"),
 ("vec3 em=tone*(.09+.75*br);","vec3 em=tone*(.08+.85*br);"),
 ("bl*mix(.22,1.7,uNight)","bl*mix(.22,1.15,uNight)"),
 ("vC.rgb*2.4,uNight)*p;","vC.rgb*mix(2.3,.95,smoothstep(120.,900.,length(vV))),uNight)*p;"),
])
