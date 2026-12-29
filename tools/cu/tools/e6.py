import re
import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
def ed(f,subs):
    p=R+f; s=open(p,encoding='utf8').read()
    for a,b in subs:
        assert s.count(a)>=1,(f,s.count(a),a[:100]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
p=R+'src/gfx/sky.js'; s=open(p,encoding='utf8').read()
s=re.sub(r"hs: 0x9ed0ff, hg: 0xb4cbe0, hi: 0\.66","hs: 0xc8e2fc, hg: 0xc4d4e2, hi: 1.0",s); s=s.replace("hs: 0x9cccfc, hg: 0xb4c8dc, hi: 0.66","hs: 0xc8e0fa, hg: 0xc4d2e0, hi: 1.0").replace("hs: 0x8cbcf4, hg: 0xa8bcd6, hi: 0.68","hs: 0xb4d2f6, hg: 0xb4c4d8, hi: 0.95").replace("hs: 0x6c9ce8, hg: 0x6c98cc, hi: 0.66","hs: 0x86aee8, hg: 0x7ea2cc, hi: 0.72"); s=s.replace("this.hour = 17.5; this.cloud","this.hour = 9.5; this.cloud")
open(p,'w',encoding='utf8').write(s)
ed('src/gfx/materials.js',[("vec3 sky3=vec3(.27,.56,.95);","vec3 sky3=vec3(.38,.66,.97);")])
ed('src/main.js',[("sky.hour = 17.7; const col","sky.hour = 9.6; const col"),("this.sky.hour = 17.7;","this.sky.hour = 9.6;"),("this.sky.hour = 17.2;","this.sky.hour = 8.6;"),("background:#0c0720","background:#0a2a52"),
 ("[V(330, 150, 640), V(210, 205, 520), V(0, 170, 0), V(-60, 230, -60)]","[V(330, 150, 640), V(230, 215, 520), V(0, 190, 0), V(-40, 270, -60)]"),
 ("[V(-520, 120, 420), V(-380, 150, 300), V(-60, 150, -60), V(0, 200, 0)]","[V(-900, 230, 340), V(-620, 300, 420), V(0, 190, -40), V(-20, 260, -40)]")])
# CSS
p=R+'src/ui/style.css'; s=open(p,encoding='utf8').read()
def r(a,b):
    global s; assert a in s,a; s=s.replace(a,b)
r("--pink: #ff2d8a; --cyan: #19e3ff; --gold: #ffd23a; --sun: #ff8a4a; --ink: #0c0720; --glass: rgba(14, 8, 34, .62)","--pink: #1f86f0; --cyan: #5fdcff; --gold: #ffdf7a; --sun: #9ad4ff; --ink: #0a2a52; --glass: rgba(8, 34, 70, .62)")
s=s.replace("rgba(12, 6, 30","rgba(8, 32, 66").replace("rgba(6, 2, 20","rgba(2, 16, 40").replace("rgba(18, 10, 44, .93)","rgba(10, 40, 80, .92)").replace("rgba(9, 4, 26, .66)","rgba(8, 38, 80, .5)").replace("rgba(255, 45, 138","rgba(31, 134, 240").replace("#1a1030","#0a2a52").replace("rgba(8, 6, 28, .82)","rgba(8, 34, 70, .86)").replace("#081630","#0b3a6e")
r("linear-gradient(180deg, #2a1650, #7a2a6e 70%, #331a4a)","linear-gradient(180deg, #cfe9ff, #8cc4f4 70%, #dff0fd)")
r("#ffb3d9 60%, #ff5aa8)","#cdeaff 60%, #6cbcff)"); r("rgba(20, 0, 40, .7)","rgba(0, 30, 70, .7)"); r("color: #ff8ac4;","color: #9adcff;"); r("color: #ff7ae0;","color: #8adcff;")
r("rgba(14, 5, 38, .82), rgba(14, 5, 38, .35) 42%","rgba(8, 48, 104, .74), rgba(14, 74, 146, .30) 42%")
r("linear-gradient(180deg, #ffe2a8, #ff9a5a 34%, #ff2d8a 62%, #8a3dff)","linear-gradient(180deg, #ffffff 8%, #e4f4ff 40%, #9ad6ff 72%, #5cb4ff)"); r("drop-shadow(0 4px 18px rgba(31, 134, 240, .35))","drop-shadow(0 3px 14px rgba(0, 48, 110, .55))")
r("text-shadow: 0 1px 6px #0c0720","text-shadow: 0 1px 6px #063066"); r("rgba(16, 8, 42, .58)","rgba(8, 44, 92, .58)"); r("linear-gradient(90deg, #ff2a3a, #ff8a3a)","linear-gradient(90deg, #ff4a5a, #ff9a6a)")
r("linear-gradient(180deg, #150a3a 0%, #4a1a6e 32%, #c2307e 56%, #ff8a4a 74%, #ffcf7a 82%, #2a1040 82%)","linear-gradient(180deg, #1a62c8 0%, #4aa0ee 36%, #a4d6fb 62%, #eef8ff 82%, #1c5ca4 82%)")
r("color: #07121c","color: #062a50")
open(p,'w',encoding='utf8').write(s)
ed('src/ui/menu.js',[("/** Màn tải: hoàng hôn vẽ bằng SVG. */","/** Màn tải: thành phố trắng giữa trời xanh, vẽ bằng SVG. */"),("'#ffd9a0'","'#7ac4fa'"),("'#ff7ac0'","'#4a9cf0'"),("'#7af0ff'","'#a8e0ff'"),('fill="#1c0c38"','fill="#1f5ca8"'),
 ('<circle cx="1090" cy="560" r="190" fill="#ffe0a0"/><g fill="#d8447e">${[610, 640, 672, 706].map((y, i) => `<rect x="880" y="${y}" width="420" height="${7 + i * 4}"/>`).join(\'\')}</g>','<circle cx="1090" cy="330" r="170" fill="#d4ecff" opacity=".75"/><ellipse cx="1090" cy="330" rx="330" ry="52" fill="none" stroke="#e8f6ff" stroke-width="13" opacity=".8" transform="rotate(-9 1090 330)"/>'),
 ("'#8a2a78', false","'#b4dcfa', false"),("'#4a1a5e', true","'#dceefc', true"),('fill="#4a1a5e" d="M1322','fill="#eef8ff" d="M1322'),("'#22103c', true","'#f8fcff', true"),('fill="#1c0c34"','fill="#1c5ca4"')])
ed('src/ui/thumbs.js',[("0xffe0c8, 3.2","0xfff6ea, 3.2"),("0xff4aa8, 3","0x8ad0ff, 2.6"),("0x9ab4ff, 0x50204a, 1.5","0xd4eaff, 0x8ab0d8, 1.6")])
ed('src/ui/map.js',[("beach: '#cfa878', deco: '#5a3f66', old: '#6a4a3a', park: '#2f6a45', garden: '#3d5f55', lagoon: '#0f3a66', plaza: '#6a3a86', spire: '#7a4aa8', port: '#4a5570', industrial: '#4a4438', downtown: '#3a3f6a', mid: '#3c4058'","beach: '#e4d6b4', deco: '#4a7cae', old: '#5a84a8', park: '#4a9a6a', garden: '#4a8e96', lagoon: '#1c6ab4', plaza: '#5a9ee0', spire: '#7ab8f4', port: '#5a7a9c', industrial: '#567494', downtown: '#3f74b4', mid: '#466e9e'"),
 ("'#0b1c3a'","'#0f4a8a'"),("'#2b2d44'","'#26507e'"),("'#8a7a80'","'#c4d8ea'"),("'#4a8a5a'","'#5aa878'")])
p=R+'index.html'; s=open(p,encoding='utf8').read(); s=s.replace('content="#0a0618"','content="#1a62c8"').replace("%23120a2a","%231a62c8").replace("%23ff2d8a","%23ffffff").replace("%2319e3ff","%237fdcff"); open(p,'w',encoding='utf8').write(s)
# xe: trắng, xanh, bạc là chính, vẫn giữ vài màu nhấn
s=open(R+'src/entities/vehicleModels.js',encoding='utf8').read(); a="0xff2d6a, 0x16c8e8, 0xf6f4fa, 0x1b1c28, 0xffb020, 0x7a3dff, 0x22d08a, 0xff6a2a, 0x3a6aff, 0xd8dce8, 0xe8d0b0, 0x8a1238"; assert a in s
s=s.replace(a,"0xff2d6a, 0x16c8e8, 0xfafcff, 0x24344c, 0xffc23a, 0x5a7dff, 0x2ad0b0, 0x8accff, 0x2a7af4, 0xdce8f4, 0xf2e6cc, 0x0f4a9c"); s=s.replace("0xff4ac0","0x7ad4ff"); open(R+'src/entities/vehicleModels.js','w',encoding='utf8').write(s)
s=open(R+'src/world/traffic.js',encoding='utf8').read(); s=s.replace("0xff4ac0","0x7ad4ff"); open(R+'src/world/traffic.js','w',encoding='utf8').write(s)
