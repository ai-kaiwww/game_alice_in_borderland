import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
def ed(f,subs):
    p=R+f; s=open(p,encoding='utf8').read()
    for a,b in subs:
        assert s.count(a)==1,(f,s.count(a),a[:100]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
ed('src/gfx/globals.js',[("  uDetail: { value: 1 },","  uDetail: { value: 1 },\n  uLite: { value: 0 }, // 1 khi vẽ vào gương phản chiếu: tô nhà bằng công thức rút gọn"),("uniform float uTime, uNight, uWet, uReflOn, uDetail;","uniform float uTime, uNight, uWet, uReflOn, uDetail, uLite;")])
ed('src/gfx/materials.js',[
("      if(abs(nW.y)<.6 && sty>0 && sty<8){\n","""      if(uLite>.5){
        // Trong gương chỉ cần mảng màu và ánh đèn vì ảnh sẽ bị làm nhoè
        if(abs(nW.y)<.6&&sty>0&&sty<8){ vec2 q=floor(vFac.xy*vec2(.5,.5)); vec3 r=h23(q+seed*113.); float w=sty==7?.9:.55; diffuseColor.rgb=mix(base*grad,mix(vec3(.05,.2,.45),vec3(.12,.4,.7),ht),w); bRough=.4; bMetal=.2;
          float on=step(r.x,(sty==7?1.:.36)*mix(.1,1.,uNight)); bEmis+=mix(vec3(1.,.84,.64),vec3(.6,.84,1.),r.y)*on*(sty==7?.42:.10+.7*r.z*r.z*r.z*r.z)*mix(.32,1.5,uNight)*w; } else diffuseColor.rgb=base*.9;
      } else if(abs(nW.y)<.6 && sty>0 && sty<8){
"""),
])
ed('src/gfx/sky.js',[("if(uSimple<.5&&rd.y<.2){","if(uSimple<.5&&uLite<.5&&rd.y<.118){")])
ed('src/gfx/pipeline.js',[
("G.uRefl.value = this.black; G.uDetail.value = 0;","G.uRefl.value = this.black; G.uDetail.value = 0; G.uLite.value = 1;"),
("G.uRefl.value = tex; G.uDetail.value = dt; sm.autoUpdate = au;","G.uRefl.value = tex; G.uDetail.value = dt; G.uLite.value = 0; sm.autoUpdate = au;"),
("    if (this.refl) this.renderReflection();","""    // Bay cao thì gương và bóng đổ thay phiên nhau, mỗi thứ vẽ lại cách một khung hình: mắt không nhận ra mà nhẹ hẳn
    const odd = (this.tick = (this.tick || 0) + 1) & 1, alt = camera.position.y, jump = this.lastP.distanceToSquared(camera.position) > 900; this.lastP.copy(camera.position);
    if (this.refl && (alt < 12 || odd || jump)) this.renderReflection();
    r.shadowMap.autoUpdate = alt < 60 || !odd || jump;"""),
("  flareVis = 0;","  flareVis = 0; lastP = new THREE.Vector3(1e6, 0, 0);"),
("shadow: 2048, refl: 0.5,","shadow: 2048, refl: 0.42,"),
])
