import re
import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
p=R+'src/world/city.js'; s=open(p,encoding='utf8').read()
def r(a,b,n=None):
    global s; c=s.count(a); assert c>=1 and (n is None or c==n),(c,a[:100]); s=s.replace(a,b)
i=s.index('const NC = {'); j=s.index('class GroundBuilder')
s=s[:i]+'''// Bảng màu "băng & mây": trắng gốm, xanh dương nhạt, điểm chút vàng nắng.
const NC = { pink: 0x6fc4ff, cyan: 0x19d4ff, violet: 0x4a8dff, amber: 0xffd890, mint: 0x5cf0e0, red: 0xff5a4a, white: 0xe8f6ff };
const NCS = [NC.cyan, NC.white, NC.pink, NC.cyan, NC.white, NC.violet, NC.mint, NC.white, NC.amber];
const PAL = {
  downtown: [0xf4f8fc, 0xe6f0fa, 0xf8fafc, 0xdcebf8, 0xeef4fa], mid: [0xf2f6fa, 0xd6e8f8, 0xe8f0f8, 0xc2def6, 0xfafcfe],
  deco: [0xcfe8fb, 0xf7fbff, 0xb4dcf8, 0xe4f0fb, 0xffffff, 0xd8f0f4], old: [0xe8f0f6, 0xc4dcf0, 0xf6f2ea, 0xa8d0ee, 0xdce8f2, 0xf0f6fa], garden: [0xffffff, 0xeef6fb, 0xd8ecfa, 0xf8fbfd], industrial: [0xd2deea, 0xbccfe2, 0xe4ecf4, 0xa9c4de],
};

'''+s[j:]
for a,b in {
 '0x4a4a58':'0xd4e2ee','0x3c4050':'0xdce8f4','0x24242e':'0xe8f0f8','0x34363f':'0xc6d4e2','0x2a2c38':'0xdce8f4','0x2b2d38':'0xc8dcf0','0x14141c':'0xe6f0fa','0x3a3f4c':'0xe2ecf6','0x8ab0c8':'0xa8dcfa','0x3b4452':'0xd0e0f0','0x9ad0dc':'0xb0e4fa','0x2c3448':'0xf2f7fc','0x99b4cc':'0xc4e4fa','0x30343f':'0xe4eef8','0x4a505c':'0xd8e4f0','0x7a90a8':'0xdcecfa','0x5a6070':'0xe4edf6','0x4a4f5e':'0xccdae8','0x46505e':'0xdce8f4','0x384456':'0xeef5fb','0x5a4a52':'0x9ab4d0','0x6a5a5e':'0xdce4ec','0x4a4048':'0xb8c8d8','0x5a4a44':'0xe8f0f6','0x6a5a50':'0xe8f0f6','0x2c2a3c':'0xe4eef8','0xa8442a':'0xc4d8ec','0xc23b5a':'0x4a9cf0','0x2a2c36':'0x9ab0c6','0xf5a3b9':'0xf4f9fd','0xff5a8a':'0x6cb8f8','0xe4e6ee':'0xfafcfe','0x3c3c46':'0xdce8f2','0x3f7a3a':'0x5a9a4a'}.items(): s=s.replace(a,b)
r('[0xc23b4a, 0x2a6a72, 0x8a5a2a, 0x3a3a48]','[0x4a9cf0, 0x8accf4, 0xf6f8fa, 0xe8d4a4]')
s=s.replace('0xff6ab0','0x9adcff')
# chiều cao toà nhà cho shader
r("setback(x, z, w, d, H, r, pal, style) {\n    const S = this.S,","setback(x, z, w, d, H, r, pal, style) {\n    this.S.H = H; const S = this.S,")
r("round(x, z, R, H, r, pal, style) {\n    const S","round(x, z, R, H, r, pal, style) {\n    this.S.H = H; const S")
r("twist(x, z, w, H, r, pal, style) {\n    const S","twist(x, z, w, H, r, pal, style) {\n    this.S.H = H; const S")
r("disks(x, z, R, H, r, pal) {\n    const S","disks(x, z, R, H, r, pal) {\n    this.S.H = H; const S")
r("arch(x, z, w, d, H, r, pal, style) {\n    const S","arch(x, z, w, d, H, r, pal, style) {\n    this.S.H = H; const S")
r("slab(x, z, w, d, H, r, pal, style, signs = true) {\n    const S","slab(x, z, w, d, H, r, pal, style, signs = true) {\n    this.S.H = H; const S")
r("pod(x, y, z, R, H, r) { const S = this.S,","pod(x, y, z, R, H, r) { this.S.H = 0; const S = this.S,")
r("seed = r() * 97, col = r.pick(PAL.deco), P = roundRect(X, Z, w, d, 9, 5)","seed = r() * 97, col = r.pick(PAL.deco), P = roundRect(X, Z, w, d, 9, 5)")
r("nc = r.pick([NC.pink, NC.cyan, NC.amber, NC.mint]); let y = this.shopBase(P, X, Z, w, d, seed);","nc = r.pick([NC.pink, NC.cyan, NC.white, NC.mint]); this.S.H = H + 11; let y = this.shopBase(P, X, Z, w, d, seed);")
r("const S = this.S; S.set(7, seed).color(col); S.wall(P, P, SIDE_Y, 4.6,","const S = this.S; S.H = H; S.set(7, seed).color(col); S.wall(P, P, SIDE_Y, 4.6,")
r("cell(i, j) {\n    const type","cell(i, j) {\n    this.S.H = 0; const type")
open(p,'w',encoding='utf8').write(s)
# cây hoa trắng xanh, đèn đường, đạo cụ
def ed(f,subs):
    p=R+f; s=open(p,encoding='utf8').read()
    for a,b in subs:
        assert s.count(a)>=1,(f,a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
ed('src/world/props.js',[
 ("`hsl(${318 + r() * 28},${70 + r() * 25}%,${66 + r() * 24}%)`","`hsl(${200 + r() * 16},${60 + r() * 35}%,${80 + r() * 18}%)`"),
 ("color: 0x2a2d3a, metal: 0.8, rough: 0.35","color: 0xe4ecf4, metal: 0.4, rough: 0.3"),("color: 0x1c1e28, metal: 0.7","color: 0xb8c8d8, metal: 0.5"),("color: 0x2a2d3a, metal: 0.8, rough: 0.3 }","color: 0xe4ecf4, metal: 0.4, rough: 0.3 }"),
 ("color: 0xffdcae, glow: 2.4","color: 0xf2f8ff, glow: 2.4"),("color: 0xff2d8a, glow: 1.6","color: 0x35c8ff, glow: 1.6"),("color: 0x24242e","color: 0xb4c4d4"),
 ("color: 0xff5a8a, metal: 0, rough: 0.8","color: 0x58b4f8, metal: 0, rough: 0.8"),("color: 0x8a3a3a, rough: 0.6","color: 0xdce8f2, rough: 0.6"),("color: 0xe8483a, metal: 0, rough: 0.8","color: 0x4aa4f0, metal: 0, rough: 0.8"),
 ("[[1, 0.13, 0.06], [1, 0.5, 0.08], [1, 0.12, 0.45], [0.1, 0.75, 1]]","[[0.35, 0.75, 1], [1, 0.78, 0.4], [0.8, 0.93, 1], [0.1, 0.7, 1]]"),
 ("0xffd0a0, 1]","0xdcecff, 1]"),
])
ed('src/world/decor.js',[
 ('holoMaterial(0xff3da0, { alpha: 0.62 })','holoMaterial(0x4ac4ff, { alpha: 0.7 })'),('vec3(1.,.25,.62)*a','vec3(.35,.78,1.)*a'),
 ('mix(vec3(1.,.55,.08),vec3(1.,.08,.35),smoothstep(0.,.8,vT)); c=mix(c,vec3(.1,.9,1.),','mix(vec3(.75,.93,1.),vec3(.06,.42,1.),smoothstep(0.,.8,vT)); c=mix(c,vec3(.4,1.,1.),'),
 ('holoMaterial(0xff7a30, { alpha: 0.75','holoMaterial(0x7ad8ff, { alpha: 0.75'),('color: 0xffd9a4, glow: 0.8','color: 0xbfe4ff, glow: 0.8'),('color: 0xff2d8a, glow: 2.4','color: 0xdff2ff, glow: 2.4'),
 ('ring(R, X, 0xff2d8a, 0.45)','ring(R, X, 0xe8f6ff, 0.45)'),('k % 2 ? 0x9a4dff : 0xffa030','k % 2 ? 0x4a9dff : 0xdff2ff'),('color: 0xffa030, glow: 2','color: 0x5ac8ff, glow: 2'),
 ("const S = [[-60, 60, 0.6, 0.9, 1], [300, -180, 1, 0.45, 0.8], [-300, -60, 0.7, 0.5, 1], [180, 180, 0.4, 1, 0.9], [-180, 780, 1, 0.5, 0.7], [420, 780, 0.5, 0.9, 1]]","const S = [[-60, 60, 0.6, 0.9, 1], [300, -180, 0.8, 0.93, 1], [-300, -60, 0.35, 0.6, 1], [180, 180, 0.4, 0.95, 1], [-180, 780, 0.8, 0.93, 1], [420, 780, 0.5, 0.8, 1]]"),
])
ed('src/gfx/textures.js',[
 ("const NEON = ['#ff2d8a', '#19e3ff', '#ffb52e', '#b04dff', '#35ffa8', '#ff5a3c', '#5a8bff', '#ff7ae0'];","const NEON = ['#4ab8ff', '#19e3ff', '#ffe0a0', '#e6f5ff', '#5cf0e0', '#7ad0ff', '#5a8bff', '#ffffff'];"),
 ("'#07060f'","'#04142c'"),("'#150a24'","'#0a2a52'"),("'#0a0614'","'#04142c'"),("'#0a0716'","'#061c3c'"),
 ("['#ff2d8a', '#5a16ff']","['#8adcff', '#1a5cff']"),("['#ff7a2e', '#a3123c']","['#ffe2a8', '#4a9cf0']"),("['#35ffa8', '#0c6a8a']","['#a8fff0', '#0c7ab8']"),("'#080414'","'#04122a'"),("'#ffb38a' : '#ffe0fa'","'#fff4d8' : '#e0f4ff'"),
])
