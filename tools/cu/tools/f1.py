import sys; R=sys.argv[1].rstrip('/')+'/'  # script cũ có GHI ĐÈ file: phải tự ghi rõ thư mục đích
def ed(f,subs):
    p=R+f; s=open(p,encoding='utf8').read()
    for a,b in subs:
        assert s.count(a)==1,(f,s.count(a),a[:100]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
ed('src/gfx/globals.js',[
("  uFocus: { value: new THREE.Vector3() },\n","""  uFocus: { value: new THREE.Vector3() },
  uCity: { value: null }, // độ cao mái nhà toàn thành phố
  uSunMap: { value: null }, // độ cao mép bóng nắng
  uBounce: { value: new THREE.Color() }, // nắng dội từ tường trắng và mặt đường
  uSunLit: { value: new THREE.Color() },
  uZenC: { value: new THREE.Color() },
  uMidC: { value: new THREE.Color() },
"""),
("uniform vec3 uSunDir, uFogA, uFogB, uFogC, uFocus;","uniform vec3 uSunDir, uFogA, uFogB, uFogC, uFocus, uBounce, uSunLit, uZenC, uMidC;"),
("uniform sampler2D uNoise, uRefl;","uniform sampler2D uNoise, uRefl, uCity, uSunMap;"),
("vec3 atmoColor(vec3 rd){","""vec2 cityUV(vec2 p){ return p/2200.+.5; }
// 1 = có nắng, 0 = nằm trong bóng của nhà khác
float citySun(vec3 p, vec3 n){
  vec2 u=cityUV(p.xz+n.xz*3.4); vec2 e=abs(u-.5); float s=textureLod(uSunMap,u,0.).r;
  return max(smoothstep(-2.6,2.6,p.y+n.y*2.4-s),smoothstep(.47,.5,max(e.x,e.y)));
}
// x: phần bầu trời nhìn thấy (1 = thoáng), y: không khí trước mặt có nắng không
vec2 citySky(vec3 p, vec3 n){
  float y=p.y+1.; vec2 e=abs(cityUV(p.xz)-.5);
  float o=clamp((textureLod(uCity,cityUV(p.xz+n.xz*9.),2.4).r-y)/20.,0.,1.)*.36+clamp((textureLod(uCity,cityUV(p.xz+n.xz*28.),4.).r-y)/70.,0.,1.)*.32+clamp((textureLod(uCity,cityUV(p.xz+n.xz*46.),5.3).r-y)/150.,0.,1.)*.22;
  float l=smoothstep(-26.,16.,y+6.-textureLod(uSunMap,cityUV(p.xz+n.xz*17.),0.).r);
  float k=smoothstep(.47,.5,max(e.x,e.y)); return mix(vec2(1.-o,l),vec2(1.),k);
}
vec3 atmoColor(vec3 rd){"""),
("const attach = (shader) =>","""// ---- Nắng, bóng, bầu trời bị che và ánh sáng dội cho MỌI vật liệu chuẩn ----
{
  const C = THREE.ShaderChunk, sub = (k, a, b) => { if (!C[k].includes(a)) throw new Error('three.js đổi shader: ' + k); C[k] = C[k].replace(a, b); };
  sub('lights_fragment_begin', 'IncidentLight directLight;', `IncidentLight directLight;
#ifdef USE_FOG
  vec3 cWP=cameraPosition+vFogV*mat3(viewMatrix), cWN=inverseTransformDirection(normal,viewMatrix); vec2 cSky=uLite>.5?vec2(.75,.6):citySky(cWP,cWN);
#endif`);
  sub('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;', `{ float shK=1.;
    #ifdef USE_FOG
    vec2 sq=abs(vDirectionalShadowCoord[ i ].xy-.5); float fk=uLite>.5?1.:smoothstep(.38,.48,max(sq.x,sq.y)); if(fk>.001) shK=citySun(cWP,cWN);
    if(fk<.999) shK=mix(( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0,shK,fk);
    #else
    shK=( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
    #endif
    directLight.color*=shK; }`);
  C.lights_fragment_maps += `
#if defined(USE_FOG) && defined(RE_IndirectDiffuse)
  irradiance*=mix(.34,1.,cSky.x);
  irradiance+=uBounce*(cSky.y*.8+.2)*(.30+.95*(1.-cSky.x))*(.62-.38*dot(cWN,uSunDir));
  #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
  radiance*=mix(.42,1.,cSky.x);
  #endif
#endif`;
}

const attach = (shader) =>"""),
])
ed('src/gfx/sky.js',[
("...G, uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() },","...G, uZen: G.uZenC, uMid: G.uMidC,"),
("    this.sun.intensity = si;","    this.sun.intensity = si; G.uSunLit.value.copy(this.sun.color).multiplyScalar(si); G.uBounce.value.copy(G.uSunLit.value).multiplyScalar(0.34).multiply(_w);"),
("const _c = new THREE.Color(),","const _w = new THREE.Color(1, 0.965, 0.92), _c = new THREE.Color(),"),
("const ext = alt < 40 ? 115 : alt < 120 ? 240 : 620;","const ext = alt < 40 ? 95 : 230; // ngoài vùng này bóng lấy từ bản đồ bóng của cả thành phố"),
])
ed('src/main.js',[
("import { City } from './world/city.js';","import { City } from './world/city.js';\nimport { CityLight } from './gfx/citylight.js';"),
("    const M = await models;","    this.light = new CityLight(r, col); sky.light = this.light;\n    const M = await models;"),
])
s=open(R+'src/gfx/sky.js',encoding='utf8').read(); a="  apply(force) {"; assert s.count(a)==1
s=s.replace("    if (force || dh > 0.22) this.updateEnv();","    if (force || dh > 0.22) this.updateEnv();\n    this.light?.update(force);"); open(R+'src/gfx/sky.js','w',encoding='utf8').write(s)
