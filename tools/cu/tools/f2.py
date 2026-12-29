import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
p=R+'src/gfx/materials.js'; s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
r("      float bRough, bMetal; vec3 bEmis;\n","      float bRough, bMetal, bWin, bPane; vec3 bEmis; vec2 bTilt;\n")
r("""      .replace('#include <fog_pars_fragment>', /* glsl */ `#include <fog_pars_fragment>
""","""      .replace('#include <fog_pars_fragment>', /* glsl */ `#include <fog_pars_fragment>
      // Phản chiếu trong kính: dò tia trên bản đồ độ cao thành phố, trúng nhà thì tô mặt tiền, trượt thì lấy trời mây
      vec3 skyMirror(vec3 R){
        float y=max(R.y,0.); vec3 c=mix(atmoColor(R),uMidC,smoothstep(0.,.26,y)); c=mix(c,uZenC,smoothstep(.14,.85,y)); vec2 q=R.xz/(y+.16);
        float n=texture2D(uNoise,q*.055+uTime*.0006).r*.62+texture2D(uNoise,q*.17).g*.38; float k=smoothstep(.47,.66,n)*smoothstep(.02,.2,y); vec3 cl=mix(vec3(1.10),uFogA*.55+.05,uNight);
        return mix(c,cl,k*.85)+uSunLit*.6*pow(max(dot(R,uSunDir),0.),420.);
      }
      vec3 mirrorCity(vec3 o, vec3 R){
        vec3 sky=skyMirror(R); float t=9.,pt=0.; vec3 q=o; float H=0.; bool hit=false;
        for(int i=0;i<11;i++){ q=o+R*t; if(q.y<0.){ hit=true; H=0.; break; } if(q.y>900.) break; H=textureLod(uCity,cityUV(q.xz),i<4?0.:1.).r; if(q.y<H-1.){ hit=true; break; } pt=t; t*=1.42; }
        if(!hit) return sky;
        for(int i=0;i<4;i++){ float m=(pt+t)*.5; q=o+R*m; float h=textureLod(uCity,cityUV(q.xz),0.).r; if(q.y<max(h-1.,0.)){ t=m; H=h; } else pt=m; }
        q=o+R*t; float sun=citySun(q-R*5.,vec3(0.)); vec3 c;
        if(H<2.||q.y<.6){ c=vec3(.20,.24,.30)*(uSunLit*.24*sun+uMidC*.55+.02); }
        else { vec2 Rh=normalize(R.xz); float nl=max(-dot(Rh,normalize(uSunDir.xz))*length(uSunDir.xz),0.); float cell=h21(floor(q.xz/46.)); float g=clamp(q.y/max(H,1.),0.,1.); vec3 wall=mix(vec3(.42,.68,.96),vec3(.95,.97,1.),mix(.35,1.,cell>.35?g:1.-g));
          float fl=fract(q.y/3.6), wd=fract((q.x+q.z)/3.3), fd=exp(-t*.006); float w=mix(.5,step(.3,fl)*step(.16,wd),fd); vec3 gl=mix(vec3(.10,.28,.52),sky*.7,.5); c=mix(wall*(uSunLit*.30*sun*(nl+.12)+uMidC*.5+uBounce*.35+.015),gl,w*.62);
          c+=mix(vec3(1.,.82,.6),vec3(.6,.84,1.),cell)*uNight*step(.62,h21(floor(vec2(q.y/3.6,(q.x+q.z)/3.3))))*.5*w; }
        return applyAtmo(c,R*t*1.2);
      }
""")
r("bRough=.72; bMetal=.0; bEmis=vec3(0.);","bRough=.72; bMetal=.0; bEmis=vec3(0.); bWin=0.; bPane=0.; bTilt=vec2(0.);")
# kính trung tính hơn, để phản chiếu lên màu thật
r("win*(sty==6||sty==4?.35:.5));\n        bEmis+=em*gE*win;","win*(sty==6||sty==4?.35:.5));\n        bEmis+=em*gE*win; bWin=win*(1.-step(6.5,float(sty))*.55); bPane=pane; bTilt=(h23(id+seed*7.).xy-.5)*(1.-blur);")
r("mix(vec3(.26,.52,.86),vec3(.40,.68,.95),ht)","mix(vec3(.36,.58,.84),vec3(.52,.74,.95),ht)")
r("""      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=bEmis;`);
  });""","""      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=bEmis;`)
      .replace('#include <lights_fragment_maps>', /* glsl */ `#include <lights_fragment_maps>
      #if defined(INTERIOR) && defined(USE_FOG)
      { float md=length(vFogV), mk=bWin*smoothstep(520.,300.,md)*step(uLite,.5);
        if(mk>.12){ vec3 tn=normalize(vec3(cWN.z,0.,-cWN.x)); vec3 mn=normalize(cWN+(tn*bTilt.x+vec3(0.,bTilt.y,0.))*.022); vec3 mr=reflect(normalize(cWP-cameraPosition),mn); radiance=mix(radiance,mirrorCity(cWP+cWN*1.5,mr)*(1.+bPane*.18),mk); }
        else radiance*=mix(1.,1.15,bWin); }
      #endif`);
  });""")
# gờ cửa nổi: nghiêng pháp tuyến quanh khung để nắng bắt cạnh
r("float gv=(h21(id+seed)-.5)*(1.-blur);","float gv=(h21(id+seed)-.5)*(1.-blur);")
# ---------------- biển
i=s.index("export function oceanMaterial()"); j=s.index("\n/** Neon phát sáng")
s=s[:i]+'''export function oceanMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...G }, fog: false,
    vertexShader: `varying vec3 vWP; varying vec4 vRP; uniform mat4 uReflMat; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; vRP=uReflMat*vec4(w.x,0.,w.z,1.); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `varying vec3 vWP; varying vec4 vRP; ${GLSL_COMMON}
      vec3 wv(vec2 p,vec2 d,float f,float s,float a){ float x=dot(p,d)*f+uTime*s; float c=cos(x), k=exp(sin(x)-1.); return vec3(d*c*k*f*a*1.6,k*a); }
      // mạng gân sáng dưới đáy nước nông
      float caus(vec2 p){ float a=texture2D(uNoise,p*.085+uTime*.012).r, b=texture2D(uNoise,p*.085*1.31-uTime*.014+.4).g; return pow(1.-clamp(abs(a-b)*7.,0.,1.),4.); }
      void main(){
        vec3 V=cameraPosition-vWP; float dist=length(V); V/=dist; vec2 P=vWP.xz;
        float calm=max(abs(P.x),abs(P.y))<958.?.3:1.;
        vec3 w=wv(P,vec2(.8,.6),.075,.8,.62)+wv(P,vec2(-.55,.83),.13,1.05,.33)+wv(P,vec2(.96,-.28),.23,1.5,.16)+wv(P,vec2(.1,1.),.41,2.1,.075)+wv(P,vec2(-.86,-.5),.67,2.8,.036);
        float far=clamp(340./dist,.10,1.); vec2 n=w.xy*calm*far*sqrt(far); float k=clamp(1.-dist/760.,.0,1.); n+=(texture2D(uNoise,P*.0031+uTime*.0011).rg-.5)*.16*(1.-k);
        float nk=clamp(1.-dist/150.,0.,1.); n+=((texture2D(uNoise,P*.021+uTime*.006).rg+texture2D(uNoise,P*.053-uTime*.011).gb-1.)*.40+(texture2D(uNoise,P*.17+uTime*.02).rb-.5)*.24+(texture2D(uNoise,P*.47-uTime*.035).gb-.5)*.16*nk)*k*mix(.6,1.,calm);
        vec3 N=normalize(vec3(-n.x,1.,-n.y));
        float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.); fr=min(fr,.92);
        vec3 R=reflect(-V,N); R.y=abs(R.y); float day=1.-uNight;
        vec3 sky=mix(atmoColor(R),mix(uMidC,uZenC,smoothstep(.2,.8,R.y)),smoothstep(.0,.35,R.y));
        if(uReflOn>.5){ vec2 uv=vRP.xy/vRP.w+n*clamp(9./dist,.012,.10); vec3 a=vec3(0.); for(int i=-2;i<3;i++){ float f=float(i)*1.4; a+=min(textureLod(uRefl,uv+vec2(n.x*.012*f,f*.017*(1.+k)),2.).rgb,vec3(1.9)); } sky=a/5.; }
        float inBeach=step(abs(P.x),974.)*step(900.,P.y); float off=max(P.y-963.,0.)+max(abs(P.x)-974.,0.)*step(900.,P.y); if(P.y<900.) off=calm<.5?70.:260.;
        // độ sâu: cát trắng → ngọc lam → xanh thẳm, xen các dải san hô
        float reef=texture2D(uNoise,P*.0042).r; float dp=clamp(off/mix(120.,210.,reef),0.,1.); dp=1.-pow(1.-dp,1.7);
        vec3 deep=mix(vec3(.004,.105,.235),vec3(.003,.018,.055),uNight), mid=mix(vec3(.012,.33,.47),vec3(.01,.05,.11),uNight), shal=mix(vec3(.24,.70,.70),vec3(.03,.10,.17),uNight);
        vec3 wc=mix(shal,mid,smoothstep(0.,.45,dp)); wc=mix(wc,deep,smoothstep(.35,1.,dp)); wc*=1.-.28*smoothstep(.5,.62,reef)*smoothstep(.95,.3,dp)*step(calm,1.1)*step(.5,calm);
        wc+=shal*caus(P)*.55*day*clamp(1.-dist/130.,0.,1.)*smoothstep(.6,.05,dp);
        // ánh sáng xuyên qua ngọn sóng
        float bk=pow(max(dot(-V,uSunDir)*.5+.5,0.),3.); wc+=mix(vec3(.05,.42,.42),vec3(.0,.05,.08),uNight)*max(w.z-.25,0.)*(.35+bk)*far*calm;
        float sun=citySun(vec3(P.x,1.,P.y),vec3(0.)); wc*=mix(.55,1.,sun);
        vec3 col=mix(wc,sky,fr);
        // đường nắng lấp lánh
        float rl=max(dot(R,uSunDir),0.); float sp=pow(rl,240.)*3.6; vec2 gp=P*1.7; float gz=texture2D(uNoise,gp*.13+uTime*.05).b*texture2D(uNoise,gp*.19-uTime*.043).b; sp+=smoothstep(.36,.50,gz)*pow(rl,14.)*3.2*clamp(1.-dist/620.,0.,1.); col+=uFogB*sp*sun*mix(1.35,.32,uNight);
        // bọt trên đầu sóng ngoài khơi
        float fo=texture2D(uNoise,P*.09+uTime*.01).b, fo2=texture2D(uNoise,P*.31-uTime*.02).b; vec3 fc=(uFogA*.4+.62)*mix(1.,.30,uNight)*mix(.6,1.,sun);
        col=mix(col,fc,smoothstep(.78,1.02,w.z+(fo-.5)*.7)*smoothstep(.42,.62,fo2)*.62*step(.5,calm)*clamp(1.-dist/900.,0.,1.)*smoothstep(20.,90.,off));
        if(inBeach>.5){
          float bend=sin(P.x*.05+uTime*.45)*3.2+sin(P.x*.21-uTime*.6)*1.1+sin(P.x*.011)*7.; float e=P.y-963.+bend+sin(uTime*.55)*3.; float fz=smoothstep(.34,.66,fo*.6+fo2*.45);
          float f1=smoothstep(3.6,0.,abs(e))*(.45+.75*fz), tr=smoothstep(15.,0.,e)*step(0.,e)*fz*.55; // mép sóng và vệt bọt tan
          float ro=0.; for(int i=0;i<3;i++){ float ph=fract(uTime*.055+float(i)/3.); float z=mix(62.,2.,ph); float q=e-z+sin(P.x*.03+float(i)*2.1)*5.+(fo-.5)*7.; float br=smoothstep(0.,.25,ph)*smoothstep(1.,.8,ph); ro+=(smoothstep(2.4,0.,abs(q))+smoothstep(9.,0.,q)*step(0.,q)*.55*fz)*br*smoothstep(.30,.62,fo2+br*.22); col+=shal*smoothstep(4.,0.,abs(q+3.))*br*.22*day; }
          col=mix(col,fc,clamp(f1+tr+ro*.85,0.,1.)*.92); }
        gl_FragColor=vec4(applyAtmo(col,-V*dist),1.);
      }`,
  });
}
'''+s[j:]
open(p,'w',encoding='utf8').write(s)
