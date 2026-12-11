/** Original Round 2 sky remains a self-contained, texture-free fallback. */
export const proceduralStarryFragment = `
  uniform float uTime; uniform float uAspect; varying vec2 vUv;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ring(float r,float at,float w){return exp(-pow((r-at)/w,2.));}
  void main(){
    vec2 p=vec2((vUv.x-.5)*uAspect,vUv.y);
    vec3 deep=vec3(.043,.118,.294), cobalt=vec3(.114,.227,.561);
    vec3 blue=vec3(.243,.388,.784), pale=vec3(.54,.66,.85);
    vec3 yellow=vec3(.949,.761,.188), halo=vec3(.969,.878,.545);
    vec3 col=mix(deep,cobalt,smoothstep(.12,1.,vUv.y)*.65);
    float flow=p.y+sin(p.x*3.1+uTime*.012)*.016+sin(p.x*7.3-p.y*4.)*.01;
    float bands=pow(.5+.5*sin(flow*120.),9.);
    col=mix(col,blue,bands*.12*smoothstep(.28,.85,p.y));
    for(int i=0;i<3;i++){
      vec2 center=i==0?vec2(-.24*uAspect,.73):i==1?vec2(.18*uAspect,.63):vec2(-.42*uAspect,.40);
      float size=i==0?.31:i==1?.235:.115;
      vec2 q=(p-center)/size;
      float r=length(q), a=atan(q.y,q.x);
      float curl=a*2.-r*12.+uTime*(i==1?-.025:.018);
      float ribbon=pow(.5+.5*sin(curl),7.);
      float outer=1.-smoothstep(.48,1.4,r);
      float core=1.-smoothstep(0.,.13,r);
      float grain=.78+.22*hash(floor((p+vec2(a*.006,r*.005))*480.));
      float scratch=.66+.34*pow(.5+.5*sin(r*147.+a*5.),2.);
      col=mix(col,mix(blue,pale,.35+.3*sin(r*3.)),ribbon*outer*.8*grain*scratch);
      col=mix(col,pale,core*.32);
    }
    for(int i=0;i<10;i++){
      float f=float(i);
      vec2 center=vec2((fract(f*.618+.09)-.5)*uAspect,.46+fract(f*.381+.37)*.48);
      float r=length(p-center);
      float size=.012+mod(f,3.)*.003;
      float pulse=.94+.06*sin(uTime*.6+f*2.7);
      float rings=ring(r,size*1.7,size*.24)*.28+ring(r,size*2.65,size*.22)*.18;
      float glow=exp(-r*r/(size*size*4.))*.14;
      col=mix(col,halo,clamp((rings+glow)*pulse,0.,.65));
      col=mix(col,yellow, (1.-smoothstep(size*.45,size*.82,r))*pulse);
      col=mix(col,vec3(.91,.93,.97),(1.-smoothstep(0.,size*.3,r))*.6);
    }
    vec2 moon=p-vec2(.36*uAspect,.82);
    float r=length(moon), radius=.056;
    col=mix(col,halo,ring(r,radius*1.35,.004)*.30+exp(-r*r/.009)*.10);
    float crescent=(1.-smoothstep(radius-.002,radius,r))*smoothstep(radius*.79,radius*.83,length(moon-vec2(.022,.012)));
    col=mix(col,halo,crescent);
    float paper=(hash(floor(vUv*vec2(1200.,800.)))-.5)*.012;
    gl_FragColor=sRGBTransferEOTF(vec4(col+paper,1.));
    #include <colorspace_fragment>
  }
`;

/** Periodic, two-stage domain warp; one texture sample, bounded noise work. */
export const paintingStarryFragment = `
  uniform sampler2D uPainting;
  uniform float uTime;
  uniform float uAspect;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){ return .57*noise(p)+.28*noise(p*2.03+7.2)+.15*noise(p*4.01-3.8); }
  void main(){
    float aspect=2048./1450.;
    // Cover with a little overscan: no stretched brushstrokes or exposed borders.
    vec2 fit=vec2(min(1.,uAspect/aspect),min(1.,aspect/uAspect))*.94;
    vec2 uv=.5+(vUv-.5)*fit;
    float phase=uTime*6.283185/32.;
    vec2 orbit=vec2(cos(phase),sin(phase));
    vec2 p=uv*vec2(4.2,3.4);
    vec2 warp=vec2(fbm(p+orbit*.65),fbm(p+vec2(4.7,9.2)-orbit*.65));
    float stream=fbm(p+warp*2.0+orbit);
    // Horizontal streaming dominates. <2% UV displacement keeps the painting intact.
    vec2 flow=vec2(sin(phase+p.y*2.8+stream*3.2)*.018,
                   cos(phase+p.x*2.2+warp.y*2.4)*.006);
    vec3 paint=texture2D(uPainting,clamp(uv+flow,vec2(.002),vec2(.998))).rgb;
    // Texture is sRGB-decoded by the GPU. Pulse just the bright, warm painted areas.
    float light=dot(paint,vec3(.2126,.7152,.0722));
    float glow=smoothstep(.22,.57,light)*smoothstep(.0,.12,paint.r-paint.b);
    paint*=1.+glow*.075*sin(phase*2.+.6);
    vec3 fog=sRGBTransferEOTF(vec4(.043137,.117647,.294118,1.)).rgb;
    float fade=smoothstep(.16,.54,vUv.y)*smoothstep(.015,.23,uv.y)
      * (1.-smoothstep(.88,1.,vUv.y));
    gl_FragColor=vec4(mix(fog,paint,fade),1.);
    #include <colorspace_fragment>
  }
`;
