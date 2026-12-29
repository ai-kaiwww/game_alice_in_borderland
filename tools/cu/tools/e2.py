import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
p=R+'src/gfx/materials.js'; s=open(p,encoding='utf8').read()
i=s.index("      bRough=.72; bMetal=.0; bEmis=vec3(0.);"); j=s.index("      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=bRough;`)")
new=r'''      bRough=.72; bMetal=.0; bEmis=vec3(0.);
      vec3 nW=normalize(vWN); float seed=vFac.z, sw=vFac.w+.0004; int sty=int(floor(sw)); float Hb=fract(sw)*1024.; vec3 base=diffuseColor.rgb;
      float far=length(cameraPosition-vWP);
      float hs=h11(seed*17.3), hs2=h11(seed*31.7+2.);
      // Chuyển sắc trắng ↔ xanh dương nhạt theo chiều cao từng toà (gk: 0 = xanh, 1 = trắng)
      float tall=smoothstep(26.,110.,Hb), ht=clamp(vWP.y/max(Hb,24.),0.,1.), gk=smoothstep(.02,.92,hs2<.32?1.-ht:ht);
      vec3 sky3=vec3(.27,.56,.95); vec3 grad=mix(sky3*1.05,vec3(1.),mix(.8,gk,tall));
      if(abs(nW.y)<.6 && sty>0 && sty<8){
        vec2 c=vFac.xy; vec2 fw=max(fwidth(c),vec2(1e-4)); float px=max(fw.x,fw.y);
        vec2 mr; float wr=.08; float litP; vec3 warm=vec3(1.,.80,.56), cool=vec3(.50,.78,1.);
        litP=.42;
        if(sty==1){ mr=vec2(.035,.05); litP=.34; }                    // kính liền
        else if(sty==2){ mr=vec2(.0,.27); litP=.46; }                 // băng ngang
        else if(sty==3){ mr=vec2(.24,.02); litP=.40; }                // lam dọc
        else if(sty==4){ mr=vec2(.17,.24); litP=.40; }                // chung cư
        else if(sty==5){ mr=vec2(.10,.30); litP=.22; }                // công nghiệp / megastructure
        else if(sty==6){ mr=vec2(.22,.20); litP=.36; }                // art-deco
        else { mr=vec2(.03,.10); litP=1.; }                           // 7: mặt tiền cửa hàng
        vec2 f=fract(c), id=floor(c);
        vec2 aa=fw*.75;
        vec2 e=smoothstep(mr-aa,mr+aa,f)*smoothstep(mr-aa,mr+aa,1.-f);
        float blur=clamp(px*1.9-.45,0.,1.);
        float win=mix(e.x*e.y,(1.-2.*mr.x)*(1.-2.*mr.y),blur);
        float lv=max(0.,log2(px*2.2)); float l0=exp2(floor(lv)), l1=l0*2.; float lf=fract(lv);
        // Hoa văn lớn của vỏ nhà: còn đọc được từ cách xa cả cây số
        float cov=0., bd=0., bl=0.; int pat=int(hs*4.999);
        if(sty<=3||sty==5){
          if(pat==0){ cov=smoothstep(2.45-fw.x,2.45+fw.x,abs(fract(c.x/6.)-.5)*6.); }
          else if(pat==1){ vec2 p=vec2(c.x/8.,c.y/11.); float fp=fw.x/8.+fw.y/11.; cov=smoothstep(.448-fp,.448+fp,max(abs(fract(p.x+p.y)-.5),abs(fract(p.x-p.y)-.5))); }
          else if(pat==2){ float th=.34+.32*sin(c.x*.42+sin(c.y*.19)*1.6+seed)*sin(c.y*.13+hs*9.); cov=mix(smoothstep(th+fw.y,th-fw.y,f.y),th,blur); }
          else if(pat==3){ float pr=mix(.45,gk*.86+.06,tall); vec2 bs=vec2(3.,2.); float a=step(h21(floor(c/(bs*max(1.,l0*.5)))+seed),pr), b=step(h21(floor(c/(bs*max(1.,l1*.5)))+seed),pr); cov=mix(a,b,lf); }
          else { float w=mix(.35,gk*.92+.05,tall); float q=abs(fract(c.x/4.)-.5)*2., fq=fw.x*.5; cov=smoothstep(w+fq,w-fq,q); }
          float P=13.+floor(hs2*8.), db=(.5-abs(fract(c.y/P)-.5))*P; bd=smoothstep(.62+fw.y,.62-fw.y,db)*tall; bl=smoothstep(.13+fw.y,.13-fw.y*.5,db)*tall*min(1.,.26/fw.y);
          win*=(1.-cov*.97)*(1.-bd);
        }
        // sáng đèn: phân cấp theo khoảng cách để không nhiễu hạt
        vec2 i0=floor(c/l0), i1=floor(c/l1);
        vec3 r0=h23(i0+seed*113.+l0), r1=h23(i1+seed*113.+l1);
        float act=litP*mix(.10,1.,uNight);
        float a0=smoothstep(act+.02,act-.02,r0.x), a1=smoothstep(act+.02,act-.02,r1.x);
        float lit=mix(a0,a1,lf)*step(.02,litP);
        vec3 hr=mix(r0,r1,lf);
        vec3 tone=mix(warm,cool,smoothstep(.22,.5,hr.y)); tone=mix(tone,vec3(.92,.97,1.),step(.8,hr.y));
        float br=hr.z*hr.z; br*=br; vec3 em=tone*(.09+.75*br);
        #ifdef INTERIOR
        if(uDetail>.5 && far<190. && px<.5){
          vec3 D=normalize(vWP-cameraPosition); vec3 T=normalize(vec3(nW.z,0.,-nW.x)); vec3 d=vec3(dot(D,T),D.y,max(-dot(D,nW),.02));
          vec3 dim=sty==7?vec3(4.2,4.4,7.):vec3(3.3,3.6,5.); vec3 h=h23(id+seed*91.);
          float bay=floor(c.x/3.)+seed*7.; vec3 stn=sty==7?mix(vec3(1.,.86,.66),mix(vec3(.45,.72,1.),mix(vec3(.35,.85,1.),vec3(.95,.97,1.),step(.5,h11(bay+5.))),step(.6,h11(bay+2.))),step(.4,h11(bay)))*.85:tone;
          vec3 rc=sty==7?shop(f,d,dim,floor(c.x)+seed*13.,stn):room(f,d,dim,h,tone);
          float cur=(sty==7)?0.:step(.62,h.z)*smoothstep(.0,.02,f.x-(.62-h.x*.4)); rc=mix(rc,tone*(.42+.12*sin(f.x*70.)),cur*.85);
          float k=smoothstep(190.,110.,far)*(1.-blur);
          em=mix(em,rc*(sty==7?1.05:.16+1.05*pow(h23(id/1.+seed*113.+1.).z,3.)),k);
          lit=mix(lit,max(lit,.045),k);
        }
        #endif
        if(sty==7){ em*=1.05; if(blur>.0||far>150.) em=mix(em,vec3(.34,.42,.50)*(.6+.8*h21(id+seed)),clamp((far-120.)/60.,0.,1.)); }
        float gE=mix(.32,1.5,uNight)*lit;
        // vỏ gốm trắng
        vec3 wc=base*grad;
        float pn=texture2D(uNoise,vWP.xz*.021+vWP.y*.017).r;
        if(sty==5){ vec2 g=fract(c*vec2(.5,.33)); float ln=max(smoothstep(.03+fw.x,.0,g.x),smoothstep(.03+fw.y,.0,g.y))*(1.-blur); vec3 ph=h23(floor(c*vec2(.5,.33))+seed); wc*=.86+.2*mix(ph.x,.5,blur); wc*=1.-ln*.45; bMetal=.18; bRough=.38+.2*ph.y; win*=step(.62,h23(id+seed*3.).x)*(1.-blur)+blur*.32; }
        else { wc*=.92+.14*pn; bRough=.46; bMetal=.04; }
        if(sty==2){ float ed=smoothstep(.05,.0,abs(f.y-.27))*(1.-blur); wc*=1.-ed*.25; }
        // kính xanh: đáy sâu, ngọn sáng, mỗi ô lệch nhẹ để có chiều sâu ở mọi khoảng cách
        float pane=mix(r0.y,r1.y,lf)-.5;
        vec3 gl=mix(vec3(.045,.17,.40),mix(vec3(.12,.36,.70),vec3(.10,.42,.62),hs),smoothstep(0.,1.,ht))*(1.+pane*.75);
        diffuseColor.rgb=mix(wc,gl,win);
        float gv=(h21(id+seed)-.5)*(1.-blur);
        if(sty!=7&&blur<1.){ float nr=1.-blur; vec2 wf=(f-mr)/(1.-2.*mr); float rec=smoothstep(.16,.0,1.-wf.y)*.6+smoothstep(.07,.0,wf.x)*.4; diffuseColor.rgb*=1.-clamp(rec,0.,.85)*win*nr;
          float fr=smoothstep(.035+fw.x,.0,abs(abs(f.x-.5)-(.5-mr.x)))*step(mr.y-.03,f.y)*step(f.y,1.-mr.y+.03)*(1.-cov); if(mr.x>.05) diffuseColor.rgb=mix(diffuseColor.rgb,base*.42,fr*nr*.7);
          float mul=smoothstep(.02+fw.x,.0,abs(f.x-.5))*step(.1,mr.x); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.66,.78),mul*win*nr*.8);
          float sill=smoothstep(.05,.0,abs(f.y-mr.y+.045))*(1.-win)*step(.1,mr.y)*step(mr.x-.05,f.x)*step(f.x,1.05-mr.x); diffuseColor.rgb*=1.+sill*nr*.3;
          float jn=max(smoothstep(.012+fw.x,.0,min(f.x,1.-f.x)),smoothstep(.014+fw.y,.0,min(f.y,1.-f.y)))*(1.-win); diffuseColor.rgb*=1.-jn*nr*.38;
          float streak=texture2D(uNoise,vec2(c.x*.13+seed,c.y*.012)).b; diffuseColor.rgb*=1.-(1.-win)*nr*.10*smoothstep(.45,.75,streak); }
        bRough=mix(bRough,wr+.05*gv,win); bMetal=mix(bMetal,sty==6||sty==4?.4:.62,win);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.26,.52,.86),vec3(.40,.68,.95),ht)*(1.+gv*.3+pane*.45),win*(sty==6||sty==4?.35:.5));
        bEmis+=em*gE*win;
        // vành sáng ở các tầng kỹ thuật + dải sáng dọc chạy trên một số toà
        bEmis+=mix(vec3(.30,.80,1.),vec3(.85,.96,1.),step(.6,hs2))*bl*mix(.22,1.7,uNight);
        if((sty==1||sty==3)&&hs>.45){ float ln=smoothstep(.10+fw.x,.02,abs(fract(c.x/9.+.5)-.5)*9.*.5)*(1.-blur*.65); float run=.35+.65*smoothstep(.75,1.,fract(c.y*.03-uTime*.16+hs)); bEmis+=mix(vec3(.15,.72,1.),vec3(.8,.94,1.),step(.72,hs))*ln*run*uNight*1.05; }
      } else if(sty==8&&nW.y>.6){
        // Mái nhà nhìn từ trên cao: pin mặt trời, vườn, giếng trời, quạt gió, sàn dạo
        vec2 g=vWP.xz/7.5+seed*3.7, id=floor(g), q=fract(g); float fr=max(fwidth(g.x),fwidth(g.y)); float r=h21(id+floor(seed*9.)), r2=h21(id+17.+floor(seed*5.));
        float n=texture2D(uNoise,vWP.xz*.09).b; vec3 deck=base*mix(vec3(.80,.90,1.),vec3(1.),.4+.6*r2)*(.9+.14*n); float nr=clamp(1.4-fr*7.,0.,1.); vec3 k=deck; bRough=.6;
        if(r<.30){ vec2 u=fract(q*vec2(5.,3.)); float l=max(smoothstep(.86-fr*4.,.92,u.x),smoothstep(.86-fr*3.,.92,u.y))*nr; k=mix(vec3(.035,.13,.36)*(1.+.5*r2),vec3(.55,.70,.88),l); bRough=.16; bMetal=.35; }
        else if(r<.48){ k=mix(vec3(.05,.17,.06),vec3(.16,.34,.10),n)*(1.1+.3*r2); k=mix(k,vec3(.75,.86,.95),smoothstep(.07,.03,abs(q.x-.5+.12*sin(q.y*9.+r*30.)))*nr); bRough=1.; }
        else if(r<.60){ vec2 u=abs(fract(q*3.)-.5); float l=smoothstep(.43-fr*3.,.47,max(u.x,u.y)); k=mix(vec3(.16,.48,.78),vec3(.88,.94,1.),l); bRough=.1; bMetal=.4*(1.-l); bEmis+=vec3(.35,.78,1.)*(1.-l)*uNight*(.35+.4*r2); }
        else if(r<.74){ vec2 u=fract(q*2.)-.5; float d=length(u), a=atan(u.y,u.x); float fan=smoothstep(.36+fr*2.,.36,d); k=mix(deck,vec3(.20,.30,.42)*(1.+.5*step(.5,fract(a*.955+uTime*(r2-.5)*3.))*nr),fan); k=mix(k,vec3(.9,.95,1.),smoothstep(.05+fr*2.,.02,abs(d-.38))); }
        else { vec2 u=abs(fract(q*3.)-.5); k*=1.-smoothstep(.455,.5,max(u.x,u.y))*.32*nr; }
        float ed=min(min(q.x,1.-q.x),min(q.y,1.-q.y)); k=mix(k,base*vec3(.94,.98,1.),smoothstep(.075+fr,.06,ed)); bEmis+=vec3(.25,.75,1.)*smoothstep(.018+fr,.0,ed)*step(.55,r2)*nr*mix(.12,.9,uNight);
        diffuseColor.rgb=k;
      } else if(abs(nW.y)>=.6){
        vec2 g=abs(fract(vWP.xz*.25)-.5); float ln=smoothstep(.47,.5,max(g.x,g.y))*smoothstep(260.,60.,far);
        float pn=texture2D(uNoise,vWP.xz*.03).r; diffuseColor.rgb=base*(.80+.28*pn)*(1.-ln*.25); bRough=.7;
      } else { float pn=texture2D(uNoise,vWP.xz*.04+vWP.y*.03).b; diffuseColor.rgb*=.88+.22*pn; bRough=.42; bMetal=.12; }
      // Ánh đèn đường xanh băng hắt ngược lên chân nhà
      { float hue=.5+.5*sin(vWP.x*.021+sin(vWP.z*.017)*2.2); vec3 sg=mix(vec3(.42,.70,1.),vec3(.08,.58,1.),smoothstep(.3,.7,hue)); sg=mix(sg,vec3(.95,.92,.82),smoothstep(.78,1.,h11(floor(vWP.x/120.)*7.+floor(vWP.z/120.)*3.1)));
        bEmis+=diffuseColor.rgb*sg*uNight*(exp(-vWP.y*.07)*.62+exp(-vWP.y*.012)*.10)*(nW.y>.6?.25:1.); }
      diffuseColor.rgb*=mix(.80,1.,smoothstep(-1.,12.,vWP.y));`)
'''
s=s[:i]+new+s[j:]
def r(a,b):
    global s; assert s.count(a)>=1,a[:90]; s=s.replace(a,b)
# ---- mặt đất
r('col=vec3(.034,.036,.046)*(.72+.6*n3.b*near+.3*n2.r); gR=.62;','col=mix(vec3(.105,.135,.175),vec3(.040,.052,.074),uNight)*(.78+.45*n3.b*near+.3*n2.r); gR=.62;')
r('gE+=vec3(1.,.18,.55)*mid*mix(.3,1.25,uNight);','col=mix(col,vec3(.8,.9,1.),mid*.8); gE+=vec3(.55,.86,1.)*mid*mix(.2,1.2,uNight);')
r('col=mix(vec3(.030,.085,.030),vec3(.075,.13,.035),n2.r)*(.6+.8*n3.b);','col=mix(vec3(.040,.125,.050),vec3(.110,.205,.065),n2.r)*(.6+.8*n3.b);')
r('mix(vec3(.9,.25,.55),vec3(1.,.8,.3),','mix(vec3(.75,.88,1.),vec3(1.,.95,.75),')
r('col=mix(vec3(.78,.62,.46),vec3(.95,.80,.62),sn)','col=mix(vec3(.80,.72,.58),vec3(.96,.90,.78),sn)')
r('gE+=col*uFogB*.30*(1.-uNight)','gE+=col*uFogB*.14*(1.-uNight)')
r('vec3 t1=(kd==4?vec3(.15,.13,.19):vec3(.16,.16,.18))*mix(1.,.62,uNight);','vec3 t1=(kd==4?vec3(.52,.62,.74):vec3(.40,.46,.53))*mix(1.,.34,uNight);')
r('mix(vec3(1.,.2,.6),vec3(.1,.8,1.),fract(r/40.-uTime*.1))','mix(vec3(.75,.92,1.),vec3(.1,.65,1.),fract(r/40.-uTime*.1))')
r('vec3 sg=mix(vec3(1.,.16,.52),vec3(.08,.55,1.),smoothstep(.3,.7,hue));\n        gE+=(col+.012)*(vec3(1.,.80,.62)*g*2.6+sg*(kd>=3?.34:.7))*uNight;','vec3 sg=mix(vec3(.40,.66,1.),vec3(.08,.55,1.),smoothstep(.3,.7,hue));\n        gE+=(col+.012)*(vec3(.92,.95,1.)*g*2.2+sg*(kd>=3?.28:.6))*uNight;')
# ---- biển
r('mix(vec3(.10,.30,.62),vec3(.03,.03,.12),uNight)','mix(vec3(.10,.36,.80),vec3(.02,.05,.16),uNight)')
r('mix(vec3(.006,.075,.13),vec3(.004,.010,.035),uNight), shal=mix(vec3(.05,.42,.42),vec3(.02,.08,.14),uNight);','mix(vec3(.006,.105,.215),vec3(.003,.018,.055),uNight), shal=mix(vec3(.06,.50,.60),vec3(.02,.10,.20),uNight);')
# ---- neon / biển hiệu ban ngày
r('vec3 c=vC.rgb*mix(.55,2.5,uNight)*p;','vec3 c=mix(vC.rgb*vC.rgb*.55+.30*vC.rgb+.05,vC.rgb*2.4,uNight)*p;')
open(p,'w',encoding='utf8').write(s)
# ---- geo: chiều cao toà nhà + gờ mái
p=R+'src/world/geo.js'; s=open(p,encoding='utf8').read()
r("this.seed = 0; this.style = 0; }","this.seed = 0; this.style = 0; this.H = 0; }")
r("this.f.push(u, w, this.seed, this.style);","this.f.push(u, w, this.seed, this.style + Math.min(0.98, this.H / 1024));")
r("""  cap(P, y, up = 1) {
    let cx = 0, cz = 0; for (const p of P) { cx += p[0]; cz += p[1]; } cx /= P.length; cz /= P.length;
    const st = this.style; this.style = 0;""","""  cap(P, y, up = 1) {
    let cx = 0, cz = 0; for (const p of P) { cx += p[0]; cz += p[1]; } cx /= P.length; cz /= P.length;
    const st = this.style, R = Math.hypot(P[0][0] - cx, P[0][1] - cz); this.style = up > 0 && st > 0 ? 8 : 0;
    if (this.style && R > 6) { // gờ mái nổi quanh mép
      const k = 1 - 1.1 / R, q = scale2(P, cx, cz, k), n = P.length, h = 1.1; this.style = 0; this.wall(P, P, y, y + h); this.wall([...q].reverse(), [...q].reverse(), y, y + h);
      const b = this.count; for (let i = 0; i < n; i++) { this.v(P[i][0], y + h, P[i][1], 0, 1, 0); this.v(q[i][0], y + h, q[i][1], 0, 1, 0); } for (let i = 0; i < n; i++) { const a = b + i * 2, c = b + ((i + 1) % n) * 2; this.quad(a, a + 1, c + 1, c); } this.style = 8;
    }""")
open(p,'w',encoding='utf8').write(s)
