import { FAN_SURFACE } from "./fan";

// Each shader describes a solid and its tissues in model coordinates.
// One full-screen triangle covers the rays. Output is premultiplied sRGB.
const HEAD = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform vec3 uEye; uniform mat4 uInv; uniform vec3 uCutN; uniform float uCut; uniform bool uMoving;
float specular=.017;
// Always 0, but the compiler can't know that, so it keeps loops as loops. Unrolled, they repeat the
// whole shape many times over and the graphics driver needs seconds to prepare it on a first visit.
#define ZERO (uRes.x<0.?1:0)
out vec4 frag;
float plane(vec3 p);
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .55*noise(p)+.28*noise(p*2.1+3.)+.17*noise(p*4.3+7.); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float seg(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
`;

const TAIL = /* glsl */ `
float plane(vec3 p){ return dot(p,uCutN)-uCut; }
float scene(vec3 p){ return max(map(p),plane(p)); }
// Loops, not four calls: see ZERO.
vec3 grad(vec3 p,float e){
  vec2 k=vec2(1,-1); vec3 n=vec3(0);
  for(int i=ZERO;i<4;i++){ vec3 d=i==0?k.xyy:i==1?k.yyx:i==2?k.yxy:k.xxx; n+=d*map(p+d*e); }
  return normalize(n);
}
float shade(vec3 p,vec3 l){
  float s=1.,t=.009;
  for(int i=ZERO;i<15;i++){
    float d=scene(p+l*t);
    s=min(s,3.4*d/t);
    t+=clamp(d,.012,.14);
    if(s<.01||t>.95) break;
  }
  return smoothstep(0.,1.,s);
}
float occl(vec3 p,vec3 n){
  float dark=0.;
  for(int i=ZERO;i<2;i++){ float r=i==0?.024:.092; dark+=(i==0?13.:4.7)*(r-scene(p+n*r)); }
  return clamp(1.-dark,.23,1.);
}
void main(){
#if defined(HERICIUM) || defined(SPLIT_GILL)
  gl_FragDepth=1.;
#endif
  vec2 q=gl_FragCoord.xy/uRes*2.-1.;
  vec4 f=uInv*vec4(q,1.,1.);
  vec3 ro=uEye, rd=normalize(f.xyz/f.w-ro);
  frag=vec4(0.);
  float b=dot(ro,rd), h=b*b-dot(ro,ro)+BOUND*BOUND;
  if(h<0.) return;
  float t=max(0.,-b-sqrt(h)), end=-b+sqrt(h);
#ifdef GLASS
  // The network occupies only a thin slab. Skip the empty space in front
  // and behind it before evaluating distances to all the branches.
  if(abs(rd.z)>.000001){
    vec2 bounds=(vec2(-uMorph.w,uMorph.w)-ro.z)/rd.z;
    t=max(t,min(bounds.x,bounds.y));
    end=min(end,max(bounds.x,bounds.y));
  } else if(abs(ro.z)>uMorph.w) return;
#endif
  // Intersect the clip half-space exactly. Only the first sample can be a
  // section, and the same field decides whether that sample is solid.
  float den=dot(rd,uCutN), origin=plane(ro);
  bool section=origin>0.;
  if(section){
    if(den>=0.) return;
    t=max(t,-origin/den);
  } else if(den>0.) end=min(end,-origin/den);
  if(t>end) return;
  float pixel=max(.00004,.462*t/uRes.y);
  float eps=min(.00038,pixel*(uMoving?.19:.075));
  float nearest=1., at=t;
  bool hit=false;
  for(int i=0;i<320;i++){
    float d=map(ro+rd*t);
    if(d<nearest){ nearest=d; at=t; }
    if(d<eps){ hit=true; break; }
    // A ray almost parallel to a cap can spend its entire budget on a
    // single fold. Keep late steps below the thinnest rib's half-width.
    t+=max(d*STEP,i<62?0.:.0011);
    if(t>end) break;
  }
  float coverage=1.;
  if(!hit){
    if(t<=end && nearest<.0012) hit=true;
    if(!hit && nearest>.5*pixel) return;
    t=at;
    if(!hit) coverage=1.-smoothstep(eps,.5*pixel,nearest);
  }
  vec3 p=ro+rd*t;
#if defined(HERICIUM) || defined(SPLIT_GILL)
  // Share the body depth with the instanced spines or cap hairs.
  vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_FragDepth=.5+.5*clip.z/clip.w;
#endif
  bool cut=section && abs(plane(p))<.00001 && hit;
  if(cut){
#if defined(HERICIUM) || defined(SPLIT_GILL)
    // The embedded bases end under this face. Resolve coplanar samples
    // in favour of the continuous flesh, including at grazing angles.
    gl_FragDepth-=.000002;
#endif
    vec3 tissue=inside(p,nearest);
    float soft=.96+.038*sin(p.y*4.-p.x*2.);
    frag=vec4(tissue*soft,1.);
    return;
  }
  float e=clamp(.45*pixel,.00032,.00115);
#ifdef RHIZOPUS
  // Broaden the normal sample at the bends of the broad vegetative tubes.
  if(p.y<-.34) e=max(e,.0065);
#endif
  vec3 n=grad(p,e);
  vec3 eye=-rd, right=normalize(uInv[0].xyz), up=normalize(uInv[1].xyz);
  vec3 L=normalize(-.82*right+up+.48*eye);
  float facing=clamp(dot(n,eye),0.,1.);
  vec3 color;
#ifdef GLASS
  color=glass(p,n,rd,L,facing);
  coverage*=mix(1.,opacity,smoothstep(.81*uMorph.w,uMorph.w,uCut));
#else
  vec3 albedo=skin(p,n);
  float diffuse=max(0.,dot(n,L));
  float shadow=uMoving||diffuse<=0.?1.:shade(p+n*.004,L);
  float ao=occl(p,n);
  float bounce=.5+.5*dot(n,up);
  float kicker=max(0.,dot(n,normalize(right+.6*up-.32*eye)));
  vec3 fill=mix(vec3(.43,.365,.31),vec3(.35,.415,.52),bounce);
  vec3 light=(fill+.36*kicker*kicker*vec3(.84,.92,1.))*ao
            +vec3(1.04,.995,.92)*(.91*diffuse*mix(.15,1.,shadow)+.1*ao);
  vec3 radiance=albedo*albedo*light;
  float gloss=pow(max(0.,dot(n,normalize(L+eye))),24.);
  radiance+=ao*(.034*pow(1.-facing,3.)+gloss*shadow*specular);
#if defined(SHIITAKE) || defined(PULMONARIUS) || defined(ERYNGII) || defined(SUBRUFESCENS) || defined(SPLIT_GILL)
  radiance+=transmission;
#endif
#ifdef SHIITAKE
  float shaftLight=.59+.48*smoothstep(-.45,.78,dot(n,L));
  radiance*=mix(shaftLight,1.,smoothstep(-.11,.045,p.y));
#endif
  // Soft shoulder preserves texture on the light side of a white specimen.
  vec3 excess=max(radiance-.78,0.);
  color=sqrt(min(radiance,vec3(.78))+excess/(1.+excess*4.4));
#endif
  frag=vec4(clamp(color,0.,1.)*coverage,coverage);
}`;

// Two plates share a root and separate at different depths. At the
// lower edge each plate curves away from its partner in a circular arc.
export const SCHIZOPHYLLUM = `${HEAD}
#define SPLIT_GILL
uniform mat4 projectionMatrix;
#define BOUND .79
#define STEP .39
${FAN_SURFACE}
vec3 transmission=vec3(0.);
float pairField(float x,float y,float depth,float width,float split,float radius){
  float bend=depth-radius;
  float gap=width*2.5*smoothstep(split,max(split+.0001,bend*.81),y);
  vec2 p=vec2(abs(x)-gap,y-bend);
  float plate=length(vec2(p.x,max(max(-y-.004,p.y),0.)))-width;
  vec2 v=p-vec2(radius,0.);
  float arc=abs(length(v)-radius);
  if(v.y<0.) arc=length(p);
  else if(v.x>.63*v.y) arc=length(v-radius*vec2(.533,.846));
  return min(plate,arc-width);
}
// Distance, proximity to the curled lip, exposed inner face, cap boundary.
vec4 foldField(vec3 p){
  vec2 cap=fanSurface(p.xz);
  float edge=cap.y, y=cap.x-p.y;
  float flesh=max(max(-y,y-uD.x),edge);
  if(y<-.012 || edge>.027) return vec4(flesh,0.,0.,edge);
  vec2 q=p.xz+vec2(0.,.438);
  float r=length(q), a=atan(q.x,q.y);
  float wave=.012*cos(79.*r+11.*a)+.049*sin(19.*r+7.*a)+.046*cos(32.*r-4.*a)+.103*sin(6.*a+6.*r);
  float sector=5.57*a+.16+wave+.026*sin(27.*a-34.*r)+.005*sin(73.*a+94.*r);
  float f=abs(fract(sector+.5)-.5);
  float spacing=r/5.57;
  float roll=smoothstep(.003,.075,-edge);
  float variation=.52+.27*sin(49.*a+6.*r)+.18*sin(36.*a-12.*r);
  float base=(.059+.036*variation+.006*sin(31.*r+7.*a))*roll;
  float skinny=smoothstep(.075,.43,r);
  float thickness=.00152+.00095*skinny+.000123*sin(114.*r+39.*a);
  float root=smoothstep(.058,.225,r);
  float longD=base*root;
  float midD=.83*base*smoothstep(.23+.035*sin(22.*a),.39,r);
  float shortD=.61*base*smoothstep(.539+.058*cos(35.*a),.709,r);
  float split=.053+.398*variation;
  float curl=min(.0069,.056*spacing);
  float d=y-uD.x;
  float x=f*spacing;
  float primary=pairField(x,d,longD,thickness,longD*split,min(curl,.21*longD));
  float mid=pairField(.5*spacing-x,d,midD,thickness*.88,midD*(.59-.47*variation),min(curl*.81,.2*midD));
  float tip=pairField(abs(.25*spacing-x),d,shortD,thickness*.72,shortD*.41,min(curl*.62,.22*shortD));
  primary=max(primary,.058-r);
  mid=max(mid,.23+.035*sin(22.*a)-r);
  tip=max(tip,.539+.058*cos(35.*a)-r);
  vec3 closest=vec3(primary,longD,x);
  if(mid<closest.x) closest=vec3(mid,midD,.5*spacing-x);
  if(tip<closest.x) closest=vec3(tip,shortD,abs(.25*spacing-x));
  float lip=closest.y-d;
  float field=max(closest.x,edge+.004);
  return vec4(smin(flesh,field,.0045),lip,closest.z,edge);
}
float map(vec3 p){
  if(p.y>.151 || p.y<-.316) return max(p.y-.116,-.285-p.y);
  return foldField(p).x;
}
vec3 skin(vec3 p,inout vec3 n){
  vec4 f=foldField(p);
  float below=fanSurface(p.xz).x-p.y;
  float fleck=noise(p*571.);
  if(below<uD.x*.84 || f.w>-.004){
    float mat=fbm(p*53.);
    transmission=vec3(.108,.104,.095);
    return vec3(.915,.881,.795)*(.64+.38*mat+.21*fleck);
  }
  float light=exp(-abs(f.y+.0001)*397.)*smoothstep(.043,.117,length(p.xz+vec2(0.,.438)));
  float silk=1.-smoothstep(.0052,.0095,f.z);
  light*=1.-.82*silk;
  float mottle=fbm(p*27.);
  vec3 brown=mix(vec3(.36,.169,.11),vec3(.788,.508,.361),mottle);
  vec3 cream=vec3(.991,.934,.821)*(.864+.22*fleck);
  float tuft=silk*(.043+.312*fleck)*smoothstep(.011,.023,below);
  transmission=mix(vec3(.041,.015,.009)+tuft*vec3(.225,.141,.083),vec3(.466,.378,.282),light);
  return mix(mix(brown,cream,tuft),cream,min(1.,1.52*light));
}
vec3 inside(vec3 p,float dist){
  float grain=.94+.089*noise(p*405.);
  float below=fanSurface(p.xz).x-p.y;
  vec3 body=mix(vec3(.988,.935,.819),vec3(.996,.845,.673),smoothstep(.0,.044,below));
  float edge=1.-smoothstep(.0001,.0011,-dist);
  return mix(body,vec3(.628,.365,.231),edge)*grain;
}
${TAIL}`;

// A closed almond mushroom. The stem and cap share a solid core. The
// blade pattern stays fixed in xz so a vertical slice follows each blade.
export const SUBRUFESCENS = `${HEAD}
#define SUBRUFESCENS
#define BOUND .6
#define STEP .72
uniform vec4 uD;
vec3 transmission=vec3(0.);
vec3 baseFrame(vec3 p){
  p.y+=.53-uD.w;
  float t=clamp(-p.y/uD.w,0.,1.);
  p.x+=.031*sin(3.55*t)-.026*smoothstep(.68,1.,t);
  p.z-=.012*sin(5.*t);
  return p;
}
float column(vec3 p){
  float h=p.y+uD.w;
  float r=uD.z*(1.-.1*smoothstep(.39,.83,h)+.22*(1.-smoothstep(.081,.29,h))
             -.08*(1.-smoothstep(.01,.075,h)));
  float side=length(p.xz)-r+.005*(noise(p*vec3(26,8,26))-.5);
  float trim=max(-h+.14*p.x-.11*p.z,max(.63*p.z-.049,-.56*p.x-.041)-h);
  if(h<.11) trim+=.0035*(noise(79.*p)-.5);
  return smax(side,max(p.y-.19,trim),.011);
}
vec3 bellFrame(vec3 p){
  float ripple=noise(vec3(p.xz*11.,3.))-.5;
  p.y+=.056*p.x-.037*p.z+.017*ripple;
  p.xz*=vec2(1.014,.986)+.062*ripple+.023*sin(20.*p.x+6.*p.z);
  return p;
}
float roof(float r){
  return .144-1.36*clamp(r-.089,0.,.098)+.012*sin(33.*clamp(r-.089,0.,.098));
}
float bell(vec3 p){
  float r=length(p.xz);
  vec2 q=vec2(r*(1.+.069*p.y/uD.y),p.y-.017);
  q=abs(q/vec2(uD.x,uD.y-.017));
  float dome=(pow(pow(q.x,2.32)+pow(q.y,2.32),1./2.32)-1.)*uD.x;
  return smax(dome,.55*(roof(r)-p.y),.027);
}
float gills(vec3 p,float r,float a,out float depth){
  float phase=fract(a*(44./6.2831853)+.623+.052*sin(7.*a+11.*r))-.5;
  float longBlade=max(abs(phase)*r*.1428-.00116,.092+.003*sin(a*7.)-r);
  float midBlade=max((.5-abs(phase))*r*.1428-.00108,.12+.009*sin(9.*a)-r);
  float small=max(abs(abs(phase)-.25)*r*.1428-.00085,.152+.006*sin(19.*a)-r);
  depth=p.y-.008-.009*smoothstep(.145,.185,r)-.026*(1.-smoothstep(.093,.116,r))-.002*sin(17.*a);
  return max(min(longBlade,min(midBlade,small)),max(-depth,max(r-.185,.55*(p.y-roof(r))-.004)));
}
// Tears leave a skirt on the stem and scraps at the cap margin.
float veil(vec3 p,float r,float a){
  float tufts=noise(p*115.)-.5;
  float ripple=.003*sin(a*16.+r*26.)+.002*sin(a*43.)+.011*tufts+.004*sin(7.*a);
  float y=p.y+.042-.47*(r-.078)+ripple*smoothstep(.08,.164,r);
  float sheet=max(abs(y)-.011,max(.066-r,r-.198));
  vec2 q=p.xz;
  float gap=min(length(q-vec2(.087,.163))-.088,length(q-vec2(-.139,.123))-.067);
  gap=min(gap,length(q-vec2(-.033,-.17))-.064);
  return max(sheet,max(-gap+.013*tufts,r-.179+.9*ripple+.016*tufts))*.76;
}
float map(vec3 p){
  p=baseFrame(p);
  float stem=column(p);
  // Keep the bound continuous for soft shadows across the stem.
  float bound=length(max(vec2(length(p.xz)-.223,-.061-p.y),0.));
  if(bound>.074) return min(stem,bound);
  vec3 q=bellFrame(p);
  float r=length(q.xz);
  float cap=smin(stem,bell(q),.012);
  if(q.y>.184) return cap;
  float a=atan(q.z,q.x), depth;
  float top=min(cap,min(veil(q,r,a),gills(q,r,a,depth)));
  return mix(top,min(stem,bound),smoothstep(.013,.074,bound));
}
vec3 skin(vec3 p,inout vec3 n){
  p=baseFrame(p);
  vec3 q=bellFrame(p);
  float r=length(q.xz),a=atan(q.z,q.x),depth;
  float d=gills(q,r,a,depth);
  if(d<.00065 && d<bell(q)){
    float edge=exp(-max(depth,0.)*165.);
    transmission=vec3(.245,.191,.163)*(.19+.81*edge);
    return mix(vec3(.839,.696,.608),vec3(1.,.933,.83),edge);
  }
  if(q.y<.035 && veil(q,r,a)<.0006 && r>.077){
    vec3 wool=vec3(q.xz/max(r,.06)*58.,r*62.);
    float tuft=fbm(wool+noise(q*147.)*2.)+.44*(noise(q*206.)-.5);
    float fibre=noise(q*830.);
    transmission=vec3(.088,.079,.069);
    n=normalize(n+.36*vec3(tuft-.5,fibre-.5,noise(q*292.)-.5));
    return vec3(1.,.98,.936)*(.63+.58*tuft+.15*fibre);
  }
  if(q.y<.173 && (r<.09 || p.y<-.05)){
    float grain=noise(p*vec3(460,25,460)), stain=fbm(p*23.);
    n=normalize(n+.084*vec3(grain-.5,0.,noise(p*vec3(248,17,248))-.5));
    float base=(1.-smoothstep(.0,.24,p.y+uD.w));
    return mix(vec3(.944,.921,.875),vec3(.87,.768,.59),base*stain*.74)
         *(.866+.104*grain+.16*stain);
  }
  vec3 radial=vec3(q.x,0.,q.z)/max(r,.001);
  vec3 along=normalize(radial*n.y-vec3(0.,length(n.xz),0.));
  vec3 fibreCoord=vec3(q.xz/(sqrt(r*r+.007)+.065*q.y),r*1.2-q.y);
  float grain=noise(fibreCoord*vec3(139,139,41));
  float mottle=fbm(q*21.);
  vec3 uv=q*vec3(133,212,133)+.72*noise(q*124.);
  uv+=along*1.55*(grain-.5);
  float flake=noise(uv)+.37*(noise(uv*2.36)-.5)+.38*(grain-.5)+.31*(mottle-.5);
  float crown=smoothstep(.218,.302,q.y);
  float marks=smoothstep(.345,.824,flake+.167*crown);
  n=normalize(n+along*(.235*(grain-.5)+.34*(marks-.5)));
  vec3 cream=mix(vec3(.887,.767,.63),vec3(1.,.958,.868),mottle);
  vec3 umber=mix(vec3(.452,.222,.123),vec3(.833,.594,.416),.36*grain+.64*mottle);
  return mix(cream,umber,marks)*(.885+.223*grain+.08*(mottle-.5));
}
vec3 inside(vec3 p,float distance){
  p=baseFrame(p);
  vec3 q=bellFrame(p);
  float r=length(q.xz),a=atan(q.z,q.x),depth;
  if(r>.09 && gills(q,r,a,depth)<.00018 && bell(q)>.0)
    return vec3(.951,.838,.717);
  vec3 flesh=vec3(.995,.983,.945)*(.96+.043*fbm(p*62.));
  if(q.y>.006 && r>.086 && q.y>roof(r)+.003){
    float edge=1.-smoothstep(.0004,.0026,-distance);
    return mix(flesh,vec3(.58,.361,.198),edge);
  }
  return flesh;
}
${TAIL}`;

/* Agaricus. The cap sits in a slightly tilted frame. All tissue queries,
   including the cut, use this same frame and the same bent stem axis. */
export const AGARICUS = `${HEAD}
#define BOUND .87
#define STEP .73
uniform vec4 uD;
vec3 localPoint(vec3 p){
  p.y-=.17+.043*p.x-.022*p.z;
  p.x+=.044*sin(3.8*p.y);
  p.z+=.033*p.y;
  return p;
}
float stemR(float y){
  return uD.z*(.84+.15*smoothstep(.25,.65,-y)+.05*cos(y*8.));
}
float stipe(vec3 p){
  float r=length(p.xz);
  return smax(r-stemR(p.y),max(p.y-.11,-p.y-uD.w+.024*p.x-.01*noise(p*23.)),.018);
}
float ringFold(vec3 p){
  float r=length(p.xz), a=atan(p.z,p.x);
  float pleat=.005*sin(a*11.)+.003*sin(a*17.+1.)+.007*sin(4.*a);
  float v=r-stemR(p.y);
  float y=p.y+.127+.78*v+v*v*6.-pleat*smoothstep(.0,.034,v);
  return max(abs(y)-.011+.088*v,max(v-.043-pleat-.004*sin(a*32.),-v-.013))*.58;
}
vec3 capFrame(vec3 p){
  p.z-=.033*p.y; // Keep the stem bend out of the radial gill coordinates.
  float r=length(p.xz);
  float w=noise(p*6.5)-.5;
  p.xz*=vec2(.985,1.015)+.047*w+.032*p.z;
  p.y-=(.029*w+.01*(noise(p*18.)-.5))*smoothstep(.18,.5,r);
  return p;
}
float roof(float r){
  return .054-.022*smoothstep(.15,.31,r)-.132*smoothstep(.345,.51,r);
}
float dome(vec3 p){
  float r=length(p.xz);
  float upper=ell(p,vec3(uD.x,uD.y,uD.x));
  return smax(upper,roof(r)-p.y,.042);
}
// Three interleaved families. Each short blade tapers out independently.
float blades(vec3 p,out float depth){
  float r=length(p.xz), a=atan(p.z,p.x);
  // The central section bisects a gap on each side, including at the
  // shortest tier. Fade angular meander only next to those two gaps.
  float sway=.13*sin(8.*r+3.*a)+.065*sin(11.*a-15.*r);
  float t=a*(45./6.2831853)+.125+sway*smoothstep(.0,.09,abs(sin(a)));
  float u=fract(t+.5)-.5;
  float inner=.19+.007*sin(a*9.);
  float floorY=roof(r)-.101-.023*smoothstep(.25,.365,r)+.124*smoothstep(.345,.485,r)+.021*(1.-smoothstep(.19,.218,r))+.004*sin(a*17.+r*18.);
  depth=p.y-floorY;
  float width=.00154+.011*clamp(depth,0.,.1);
  float spacing=.139626*r;
  float longBlade=max(abs(u)*spacing-width,inner-r);
  float medium=max((.5-abs(u))*spacing-width,.263+.024*sin(13.*a)-r);
  float shortBlade=max(abs(.25-abs(u))*spacing-width,.362+.028*sin(19.*a)-r);
  return max(min(longBlade,min(medium,shortBlade)),
             max(max(-depth,r-.467),p.y-roof(r)-.012));
}
float map(vec3 p){
  p=localPoint(p);
  vec3 q=capFrame(p);
  float flesh=smin(dome(q),stipe(p),.044);
  float depth;
  return min(flesh,min(ringFold(p),blades(q,depth)));
}
float grain(vec3 p){
  vec2 dir=p.xz/max(.025,length(p.xz));
  return noise(vec3(dir*73.,length(p.xz)*13.+p.y*14.));
}
vec3 skin(vec3 p,vec3 n){
  p=localPoint(p);
  vec3 q=capFrame(p);
  float depth, blade=blades(q,depth), r=length(p.xz);
  if(blade<.001 && blade<dome(q)){
    float lip=1.-smoothstep(.0005,.009,depth);
    vec3 c=mix(vec3(.26,.119,.085),vec3(.65,.365,.267),exp(-max(0.,depth)*53.));
    return mix(c,vec3(.91,.648,.52),.74*lip)*(.9+.17*grain(q));
  }
  if(ringFold(p)>.001 && q.y>-.165 && length(q.xz)>.19 && length(q.xz)<.466 && q.y<roof(r)+.002)
    return mix(vec3(.264,.145,.092),vec3(.77,.58,.42),smoothstep(.436,.472,r));
  if(p.y<.06 && (r<.19 || p.y<-.19 || ringFold(p)<.001)){
    float fibre=noise(vec3(p.x*117.,p.y*6.,p.z*117.));
    float split=noise(p*vec3(62.,7.,62.));
    vec3 c=mix(vec3(.76,.635,.49),vec3(.995,.954,.868),.36+.43*fibre+.21*split);
    float stain=smoothstep(.415,.64,-p.y+.045*split+.055*noise(p*33.));
    if(ringFold(p)<stipe(p)) c*=.91+.14*grain(p);
    float base=smoothstep(.54,.584,-p.y+.015*(noise(p*42.)-.5));
    c=mix(c,vec3(.59,.375,.222),stain*.45);
    return mix(c,vec3(.641,.465,.312),base*(.09+.78*smoothstep(.54,.81,fbm(p*44.))));
  }
  float bloom=fbm(q*vec3(7.,10.,8.)+1.);
  float fibre=grain(q), fleck=noise(p*146.);
  float bruise=smoothstep(.60,.83,bloom+.12*(fibre-.5)+.12*(noise(p*38.)-.5));
  float margin=1.-smoothstep(-.11,.054,q.y+.028*(fibre-.5));
  vec3 c=mix(vec3(.988,.953,.882),vec3(.70,.473,.31),.36*bruise+.16*margin+.13*bloom);
  return c*(.933+.061*fibre+.054*fleck+.022*noise(p*54.));
}
vec3 inside(vec3 p,float distanceToSkin){
  p=localPoint(p);
  vec3 q=capFrame(p);
  float depth, g=blades(q,depth), r=length(p.xz);
  if(g<=0. && dome(q)>0. && stipe(p)>0.)
    return vec3(.56,.302,.226)*(.79+.25*grain(q)+.17*noise(q*69.));
  float stem=(1.-smoothstep(.145,.217,r))*(1.-smoothstep(-.14,.145,p.y));
  float fibre=noise(p*vec3(112.,6.,112.));
  float pith=stem*(1.-smoothstep(.04,.143,r+.017*fibre));
  vec3 c=mix(vec3(.986,.967,.922),vec3(.84,.729,.61),
             .19*fbm(q*19.)+.32*stem*fibre+.14*pith+.1*noise(q*144.));
  float edge=smoothstep(-.018,.0,ell(q,vec3(uD.x,uD.y,uD.x)))*smoothstep(-.17,-.08,q.y);
  return mix(c,vec3(.691,.467,.32),.65*edge);
}
${TAIL}`;

// One harvested 'Jinxiu'. The stem, cap and blades share a continuous
// lower surface so a lengthwise section stays white through the join.
export const PULMONARIUS = `${HEAD}
#define BOUND .825
#define STEP .595
#define PULMONARIUS
uniform vec4 uD; // thickness, stem length, stem radius, wild gill depth
vec3 transmission=vec3(0.);
vec2 axis(float y){
  float h=1.+smin(y/uD.y,0.,.105);
  return vec2(-.254-.128*(1.-h)-.029*sin(6.283185*h)*(1.-h),.013*sin(6.283185*h));
}
float trim(vec3 p){
  return -p.y-uD.y+.096*(p.x+.382)+.053*p.z+.0022*(noise(p*77.)-.5);
}
float plates(vec2 v,float y,float surface,float depth){
  float r=length(v), a=atan(v.y,v.x);
  // Spread the blades over the wide part of the shell. A few extra
  // blades begin close to the edge, between the longer ones.
  float bend=.129*sin(6.*a+10.*r)+.061*sin(15.*a-22.*r)+.036*sin(23.*a+56.*r);
  float phase=(a+.54*sin(a))*6.366198+.15+bend;
  float unit=r*.15707963/(1.+.54*cos(a));
  float u=abs(fract(phase+.5)-.5);
  float start=-.207+.054*sin(19.*a)+.039*sin(31.*a+.56);
  float primary=max(u*unit,start-y);
  float second=.202+.044*sin(13.*a)+.025*sin(21.*a);
  float third=.374+.086*sin(17.*a+.4)+.059*sin(27.*a-1.);
  float foot=.48*max(surface,0.);
  float extra=min(max((.5-u)*unit,second-r+foot),max(abs(.25-u)*unit,third-r+foot));
  float width=.00224+.00029*sin(34.*a+22.*r)+.00088*(1.-smoothstep(.0,.023,surface));
  float fade=smoothstep(start,.021,y);
  float height=mix(.236*fade,1.,smoothstep(-.106,.008,y));
  return max(min(primary,extra)-width,surface-depth*height);
}
// x and y are distances to flesh and blades, z to the coloured surface,
// w is the distance from the bottom of the flesh to a blade's free edge.
vec4 tissue(vec3 p){
  p.y-=.365;
  vec2 v=p.xz-axis(p.y);
  float r=length(v);
  float shaft=r-uD.z*(1.+.056*sin(6.724*p.y)+.25*smoothstep(-.36,.02,p.y));
  if(abs(shaft)<.022) shaft+=(1.-smoothstep(-.39,-.032,p.y))*(.006*(noise(p*vec3(22.,6.,22.))-.5)+.0016*(noise(p*vec3(107.,21.,107.))-.5));
  if(p.y<-.341){
    // A ray from below can reach the edge of the cap before the stem.
    return vec4(min(smax(shaft,trim(p),.008),-.144-p.y),1.,-1.,0.);
  }
  vec2 q=(p.xz-vec2(.014,0.))*vec2(1.233,1.);
  float b=atan(q.y,q.x);
  float edge=length(q)-.5+.043*exp(-38.*q.y*q.y)*(1.-smoothstep(-.32,-.04,q.x))
      +.011*sin(3.*b+.3)+.009*sin(5.*b+.2)+.004*sin(11.*b-1.);
  float wave=.011*sin(4.*b+.1)+.005*sin(8.*b)+.002*sin(13.*b);
  float top=uD.x-.047*exp(-43.*r*r)-.329*dot(q,q)-.151*p.x-.006+.027*p.z
      +wave*smoothstep(-.213,0.,edge);
  float taper=clamp(-edge/.415,0.,1.);
  float extent=mix(.018,uD.x,1.-pow(1.-taper,1.57));
  float depth=max(0.,smin(uD.w*smoothstep(.004,.153,-edge),.68*(extent-.018),.011));
  float belly=smax(top-extent+depth-p.y,edge,.015);
  float surface=smin(shaft,belly,.164);
  float skin=p.y-top;
  if(abs(skin)<.022) skin+=.0033*(noise(p*17.)-.5)+.00058*(noise(p*91.)-.5);
  float flesh=smax(surface,skin,mix(.062,.013,smoothstep(.115,.206,r)));
  float gill=max(max(edge+.007,skin+.012),surface-depth*smoothstep(-.307,-.052,p.y));
  if(gill<.128 && surface>-.026)
    gill=max(gill,plates(v,p.y,surface,depth));
  return vec4(flesh,gill,skin,surface);
}
float map(vec3 p){
  vec4 t=tissue(p);
  return min(t.x,t.y);
}
float grain(vec3 p){
  vec2 v=p.xz-axis(p.y-.365);
  v+=.005*vec2(noise(p*18.),noise(p*13.+.3));
  return .45*noise(vec3(v*119.,p.y*14.))+.34*noise(vec3(v*238.,p.y*21.))
    +.21*noise(vec3(v*412.,p.y*41.));
}
vec3 skin(vec3 p,vec3 n){
  vec4 t=tissue(p);
  float grit=noise(p*316.);
  if(t.y<t.x){
    float tip=smoothstep(.002,uD.w,t.w);
    float end=smoothstep(.145,.334,p.y);
    transmission=vec3(.239,.193,.154)*(.21+.79*tip)*end;
    vec3 blade=mix(vec3(.865,.773,.654),vec3(.998,.958,.893),tip);
    return mix(vec3(.967,.937,.857),blade,end)*(.958+.083*grit);
  }
  if(t.z>-.009){
    vec2 v=p.xz-vec2(-.316,.006);
    float r=length(v);
    float streak=noise(vec3(v/max(.014,r)*77.,r*12.));
    float cloud=fbm(p*11.);
    float pale=1.-smoothstep(.023,.276,length(v*vec2(.99,1.762))+.045*(cloud-.5)+.017*(streak-.5));
    float tint=.389+.372*(cloud-.5)+.158*(streak-.5)+.151*(grit-.5)+.124*smoothstep(.214,.543,r);
    vec3 taupe=mix(vec3(.292,.242,.219),vec3(.579,.47,.379),tint);
    specular=.071+.041*cloud;
    float edge=1.-smoothstep(.0,.046,-t.x+abs(t.w));
    taupe+=edge*vec3(.076,.065,.042);
    return mix(taupe,vec3(.874,.799,.665),.765*pale)*(.967+.066*noise(p*111.));
  }
  float fibre=grain(p), cloud=fbm(p*22.);
  float base=1.-smoothstep(-.575,-.328,p.y);
  vec3 stem=mix(vec3(.803,.687,.546),vec3(.995,.989,.959),.735+.43*(cloud-.5)-.27*base);
  if(p.y<-.522 && trim(p-vec3(0.,.365,0.))>-.0008)
    return mix(vec3(.782,.671,.525),vec3(1.,.987,.911),.489+.224*noise(p*107.)+.267*grit);
  return stem*(.787+.264*fibre+.115*grit+.048*noise(p*116.));
}
vec3 inside(vec3 p,float d){
  vec4 t=tissue(p);
  float grain=fbm(p*81.);
  if(t.x>0.) return vec3(.938,.857,.743)*(.914+.162*grain);
  float border=(1.-smoothstep(.002,.054,-t.x))*.126;
  vec3 c=mix(vec3(1.,.998,.979),vec3(.789,.71,.588),border+.115+.297*(.5-grain)+.201*(.5-noise(p*396.)));
  return mix(c,vec3(.446,.339,.263),smoothstep(-.007,-.001,t.z));
}
${TAIL}`;

export const ERYNGII = `${HEAD}
#define BOUND .646
#define STEP .64
#define ERYNGII
uniform vec4 uD; // cap radius, thickness, widest stem radius, length
vec3 transmission=vec3(0.);
vec3 localPoint(vec3 p){
  float t=min(.811,max(0.,(p.y+.53)/uD.w));
  p.x-=.024*sin(4.18*t-.78)-.009-.021*smoothstep(.36,.81,t);
  p.z-=.013*sin(5.4*t+.16);
  float crown=smoothstep(.16,.286,p.y);
  float drift=noise(vec3(p.xz*15.,4.2))-.5;
  p.y-=.47+crown*(.079*p.x-.041*p.z+.011*drift);
  p.xz*=vec2(.991,1.009)+crown*(.056*drift+.02*(noise(vec3(36.*p.xz,3.))-.5));
  return p;
}
float shaftRadius(float y){
  float h=(y+uD.w)/uD.w;
  float waist=smoothstep(.213,.817,h);
  return uD.z*(.554+.446*(1.-waist)-.194*pow(max(0.,1.-h/.195),2.));
}
float trimmedBase(vec3 q){
  vec2 a=abs(mat2(.83,-.558,.558,.83)*q.xz);
  float d=max(a.x-.085,max(a.y-.099,dot(abs(q.xz),vec2(.824,.566))-.103));
  return -q.y-uD.w+max(-.044*q.x+.013*q.z,d*.866);
}
// The blades are offsets from the same surface as the flaring neck.
// Their phase is constant up each vertical section, including at the cut.
float lamellae(vec3 q,float r,float collar){
  if(q.y<-.192 || q.y>.031 || r<.083 || r>.19)
    return max(collar,max(max(-q.y-.181,q.y-.021),max(.09-r,r-.178)));
  float angle=atan(q.z,q.x);
  float phase=53.*angle/6.2831853+.18+.064*sin(7.*angle+29.*r)
      +.039*sin(23.*angle-38.*r)+.038*sin(43.*angle+11.*r);
  float u=abs(fract(phase+.5)-.5);
  float spacing=r*.11855;
  float width=.00108+.00015*sin(47.*angle-24.*r)+.00051*(1.-smoothstep(0.,.016,collar));
  float start=-.125+.018*sin(14.*angle)+.013*sin(29.*angle+.8);
  float primary=max(u*spacing-width,start-q.y);
  float extra=max((.5-u)*spacing-width*.87,-.057+.024*sin(19.*angle+2.)-q.y);
  float depth=(.012+.0023*sin(31.*angle+24.*r)+.0019*sin(5.*angle))
     *smoothstep(start,start+.083,q.y)*(1.-smoothstep(.15,.176,r));
  return max(min(primary,extra),max(collar-depth,max(r-.176,q.y-.02)));
}
// Return the solid, blades, outer skin and distance from the blade roots.
vec4 tissues(vec3 q){
  float r=length(q.xz);
  float shaft=r-shaftRadius(q.y);
  if(abs(shaft)<.018 && q.y<-.171){
    float grain=noise(q*vec3(114.,16.,114.))-.5;
    shaft+=((noise(q*vec3(18.,6.,18.))-.5)*.006+.00175*grain)
      *(1.-smoothstep(-.39,-.171,q.y));
  }
  if(q.y<-.24) return vec4(smax(shaft,trimmedBase(q),.009),max(shaft,-.181-q.y),1.,shaft);
  float collar=smin(shaft,.01-q.y,.105);
  float depth=r/.148;
  float skin=q.y-uD.y-.026*(1.-depth*depth);
  skin+=.007*exp(-260.*r*r)+.0016*(noise(q*63.)-.5)+.00048*(noise(q*194.)-.5);
  float lid=smax(skin,r-uD.x,.022);
  float lip=length(vec2(r-uD.x+.0145,q.y-.004))-.0145;
  float body=smin(smax(collar,lid,.006),lip,.013);
  return vec4(body,lamellae(q,r,collar),min(lid,lip),collar);
}
float map(vec3 p){
  vec4 d=tissues(localPoint(p));
  return min(d.x,d.y);
}
float grain(vec3 p){
  p.xz+=.006*vec2(noise(p*13.),noise(p*15.+3.));
  float soft=noise(p*vec3(91.,11.,91.));
  float fine=noise(p*vec3(218.,24.,218.));
  return .31*soft+.38*fine+.31*noise(p*vec3(494.,62.,494.));
}
vec3 skin(vec3 p,vec3 n){
  vec3 q=localPoint(p);
  vec4 d=tissues(q);
  float r=length(q.xz);
  if(d.y<d.x){
    float tip=smoothstep(.0003,.011,d.w);
    float end=smoothstep(-.152,-.071,q.y);
    transmission=vec3(.192,.145,.103)*(.29+.71*tip)*end;
    vec3 cream=mix(vec3(.793,.658,.519),vec3(1.,.961,.834),.26+.74*tip);
    return mix(vec3(.949,.901,.821),cream,end)*(.94+.12*noise(q*115.));
  }
  if(q.y>.015 || (r>.163 && q.y>-.019)){
    float grain=noise(q*588.);
    float cloud=fbm(q*10.);
    vec3 sweep=normalize(vec3(q.x,.012-r*r*1.14,q.z));
    vec3 flow=q*588.+noise(q*72.);
    float hair=.33*grain+.28*noise(flow+sweep)+.21*noise(flow+2.*sweep)+.18*noise(flow+3.*sweep);
    float felt=fbm(q*80.);
    float rim=smoothstep(.159,.19,r+.022*(felt-.5));
    float edge=smoothstep(.116,.193,r+.022*(cloud-.5));
    vec3 c=mix(vec3(.335,.237,.173),vec3(.696,.556,.433),cloud+.37*(hair-.5));
    c+=vec3(.088,.07,.045)*smoothstep(.59,.764,felt)*rim;
    return mix(c,vec3(.795,.663,.519),.35*edge)*(.652+.332*hair+.146*noise(q*457.)+.205*felt);
  }
  float neck=smoothstep(-.132,-.061,q.y);
  float fleck=fbm(q*57.);
  if(q.y<-.81 && trimmedBase(q)>-.0006)
    return mix(vec3(.722,.566,.443),vec3(.994,.986,.913),.437+.464*fleck+.205*noise(q*223.));
  float fiber=grain(q);
  float base=1.-smoothstep(-.99,-.631,q.y+.115*(fleck-.5));
  float shade=.106+.115*base+.26*(fbm(q*9.)-.5)+.291*(.5-fiber)+.5*neck;
  vec3 c=mix(vec3(1.,.99,.949),vec3(.763,.608,.468),clamp(shade,0.,1.));
  float fuzz=noise(q*vec3(336.,52.,336.));
  return c*(.747+.14*fiber+.082*fleck+.071*fuzz+.063*noise(q*214.));
}
vec3 inside(vec3 p,float d){
  vec3 q=localPoint(p);
  vec4 f=tissues(q);
  float textureNoise=fbm(q*93.);
  if(f.x>0. && f.y<=.0001) return vec3(.907,.827,.716)*(.914+.161*textureNoise);
  float stalk=1.-smoothstep(-.15,.002,q.y);
  float fiber=grain(q);
  vec3 c=mix(vec3(1.,.997,.965),vec3(.837,.771,.671),
    .139+.28*(.5-textureNoise)+stalk*(.123+.68*(.5-fiber)+.182*(.5-noise(q*306.))));
  float skin=smoothstep(-.004,-.001,f.z)*smoothstep(-.013,.015,q.y);
  return mix(c,vec3(.503,.358,.225),skin);
}
${TAIL}`;

export const HERICIUM = `${HEAD}
#define HERICIUM
#define BOUND .72
#define STEP .74
uniform mat4 projectionMatrix;
uniform vec4 uBody;
float map(vec3 p){
  // The same shallow fold sets the spine roots in mane.ts.
  vec3 q=p-vec3(0.,uBody.w,0.);
  float fold=q.x+.27*q.z+.092;
  q.y+=.016*exp(-120.*fold*fold)*smoothstep(-.07,.22,q.y)+.029*q.x-.012*sin(11.*q.z+3.*q.x);
  q.y-=.009*sin(24.*q.x+9.*q.z)*cos(17.*q.z-4.*q.x);
  float hBody=q.y/uBody.y;
  float crease=hBody+.12+.048*sin(5.*atan(q.z,q.x+1e-7));
  vec3 core=q;
  core.xz/=1.-.069*exp(-51.*crease*crease);
  float body=ell(core,uBody.xyz);
  // The stem narrows towards the attachment. A low, oblique trim
  // removes its pointed end and leaves a small face at the back.
  vec3 axis=normalize(vec3(-.37,-.49,-.79));
  float h=dot(q,axis);
  float neck=length(q-axis*h)-mix(.218,.125,smoothstep(.2,.6,h));
  if(h>.215) neck+=.009*(noise(p*15.)-.5)+.003*(noise(p*37.)-.5);
  float end=h-.468+.038*p.y+.015*p.x+.006*(noise(p*11.)-.5);
  float stalk=smax(neck,max(end,.084-h),.022);
  return smin(body,stalk,.064);
}
vec3 skin(vec3 p,vec3 n){
  float grain=fbm(p*94.);
  float stem=smoothstep(.24,.37,dot(p-vec3(0.,uBody.w,0.),normalize(vec3(-.37,-.49,-.79))));
  float light=mix(.724,.985,stem)+.087*(grain-.45);
  return vec3(1.,.966,.894)*light;
}
vec3 inside(vec3 p,float d){
  float soft=fbm(p*17.);
  float grain=noise(p*181.);
  return mix(vec3(.902,.831,.72),vec3(1.,.995,.959),
    .36+.43*soft+.165*grain+.114*smoothstep(.0,.049,-d));
}
${TAIL}`;

/* Fresh shiitake. The height budget includes both tissue and blades.
   The lateral warp is independent of height, so every blade extends
   vertically into the same continuous underside even after clipping. */
export const SHIITAKE = `${HEAD}
#define BOUND .86
#define STEP .69
#define SHIITAKE
vec3 transmission=vec3(0.);
uniform vec4 uD; // cap radius, cap thickness, stem radius, stem length
vec3 pileus(vec3 p){
  float r=length(p.xz);
  float a=noise(vec3(p.xz*6.,2.))-.5;
  float b=noise(vec3(p.xz*20.,7.))-.5;
  p.y-=.049*p.x-.024*p.z+(.029*a+.009*b)*smoothstep(.0,.52,r);
  p.xz*=vec2(.987,1.013)+.044*a+.013*b;
  return p;
}
float floorOfFlesh(float r){
  return .137-.043*smoothstep(.155,.49,r);
}
float flakes(vec3 q){
  float wisps=noise(q*145.);
  float broad=noise(q*vec3(34.,36.,34.)+.8*noise(q*23.));
  float ragged=.54*broad+.34*noise(q*68.)+.26*wisps-.07;
  return smoothstep(.612,.802,ragged+.102*smoothstep(.22,.565,length(q.xz)));
}
float capBody(vec3 p){
  float r=length(p.xz);
  vec2 section=vec2(r,(p.y-.083)*uD.x/(uD.y-.083));
  float d=(length(section)-uD.x)*.48;
  if(abs(d)<.018)
    d+=.003*(noise(p*55.)-.5)+.0015*(noise(p*124.)-.5)-.0026*flakes(p);
  float disk=smax(d,floorOfFlesh(r)-p.y,.023);
  float roll=length(vec2(r-uD.x+.056,p.y-.057))-.056;
  return smin(disk,roll,.041);
}
vec3 stemFrame(vec3 p){
  float t=clamp(-p.y/uD.w,0.,1.);
  p.x+=.028*sin(3.7*t)-.049*t*t*t;
  p.z-=.031*t*t;
  return p;
}
float stem(vec3 p){
  float r=length(p.xz), t=clamp(-p.y/uD.w,0.,1.);
  float radius=uD.z*(.965+.055*smoothstep(.35,.93,t)+.074*smoothstep(.0,.12,p.y));
  float d=r-radius;
  if(abs(d)<.019) d+=.004*(noise(p*vec3(109.,16.,109.))-.5)+.006*(noise(p*32.)-.5);
  return smax(d,max(p.y-.212,-p.y-uD.w-.067*p.x+.004*(noise(p*66.)-.5)),.015);
}
float plates(vec3 q,out float depth){
  float r=length(q.xz);
  depth=0.;
  if(r<.15 || r>.505 || q.y>.18 || q.y<-.023)
    return max(max(.166-r,r-.482),max(q.y-.165,-q.y));
  float a=atan(q.z,q.x);
  float twist=.136*sin(5.*a+14.*r)+.079*sin(13.*a-8.*r)+.026*sin(39.*a-22.*r);
  float phase=52.*a/6.2831853+.125+twist*smoothstep(.0,.092,abs(sin(a)));
  float u=abs(fract(phase+.5)-.5), spacing=.12083*r;
  float bottom=.009+.029*(1.-smoothstep(.168,.246,r))
      +.047*smoothstep(.335,.472,r)+.0035*sin(17.*a+21.*r);
  depth=q.y-bottom;
  float halfWidth=.00167+.0085*clamp(depth,0.,.13)+.00018*sin(a*73.+r*29.);
  float full=max(u*spacing-halfWidth,.169+.004*sin(8.*a)-r);
  float medium=max((.5-u)*spacing-halfWidth,.246+.028*sin(17.*a)-r-.3*depth);
  float shortPlate=max(abs(u-.25)*spacing-halfWidth,.355+.037*sin(25.*a)-r-.37*depth);
  return max(min(full,min(medium,shortPlate)),
      max(max(-depth,r-.477),q.y-floorOfFlesh(r)-.022));
}
float map(vec3 p){
  vec3 q=pileus(p);
  float depth;
  float body=smin(capBody(q),stem(stemFrame(p)),.04);
  return min(body,plates(q,depth));
}
// Fine fibres follow the local slope. Evaluate them in Cartesian
// coordinates so the crown does not acquire a polar seam.
float fibreNoise(vec3 q,float frequency){
  vec3 strand=normalize(vec3(q.x,.09-length(q.xz),q.z));
  vec3 u=q*frequency+noise(q*41.);
  return .55*noise(u)+.28*noise(u+.9*strand)+.17*noise(u+1.8*strand);
}
vec3 skin(vec3 p,vec3 n){
  vec3 q=pileus(p), s=stemFrame(p);
  float depth, g=plates(q,depth), r=length(q.xz);
  float body=capBody(q);
  if(g<.001 && g<body){
    transmission=vec3(.295,.233,.164)*exp(-16.*max(depth,0.));
    float lip=1.-smoothstep(.0004,.009,depth);
    vec3 c=mix(vec3(.684,.503,.343),vec3(1.,.939,.789),exp(-max(0.,depth)*11.));
    return mix(c,vec3(1.,.977,.859),.85*lip)*(.92+.14*noise(q*89.));
  }
  if(s.y<.148 && length(s.xz)<.199){
    if(s.y<-.572 && n.y<-.82) return mix(vec3(.608,.396,.231),vec3(.905,.761,.568),fbm(s*81.));
    s.xz+=.009*vec2(noise(s*29.),noise(s*33.+8.));
    float grain=noise(s*vec3(112.,10.,112.));
    float tufts=fbm(s*vec3(57.,38.,57.));
    float hair=noise(s*vec3(253.,73.,253.)+.67*noise(s*97.));
    float base=smoothstep(.17,.64,-s.y+.11*(tufts-.5));
    float stain=clamp(.116+.523*base+.52*(tufts-.5)+.48*(grain-.5),.0,1.);
    vec3 c=mix(vec3(.978,.902,.745),vec3(.527,.289,.151),stain);
    c=mix(c,vec3(1.,.957,.852),.62*smoothstep(.54,.85,.4*tufts+.6*hair));
    return c*(.725+.22*hair+.126*grain+.2*noise(s*155.));
  }
  if(q.y<floorOfFlesh(r)+.003 && r<.441) return vec3(.872,.734,.535);
  float cloud=fbm(q*8.5+4.);
  float fibre=fibreNoise(q,148.);
  float grit=noise(q*167.);
  float scales=flakes(q);
  float edge=1.-smoothstep(.029,.142,q.y+.069*(fibre-.5)+.07*(cloud-.5));
  vec3 brown=mix(vec3(.29,.112,.062),vec3(.627,.345,.205),cloud+.39*(fibre-.5));
  brown=mix(brown,vec3(.817,.602,.414),edge*.89);
  float flecks=smoothstep(.59,.76,fbm(q*34.)+.12*(fibre-.5));
  float cover=(.78+.43*(fibre-.5))*scales+(.14+.37*edge)*flecks;
  float lifted=flakes(q+normalize(vec3(q.x,.012,q.z))*.004);
  brown*=1.-.34*max(0.,lifted-scales);
  vec3 c=mix(brown,vec3(.976,.832,.603),clamp(cover,0.,1.));
  return c*(.711+.31*grit+.258*fibre);
}
vec3 inside(vec3 p,float distanceToSkin){
  vec3 q=pileus(p), s=stemFrame(p);
  float depth, g=plates(q,depth), r=length(q.xz);
  float d=capBody(q);
  if(g<=.0001 && d>.0 && stem(s)>.0)
    return vec3(.928,.829,.685)*(.926+.134*noise(q*122.));
  float stalk=(1.-smoothstep(.13,.19,length(s.xz)))*(1.-smoothstep(.01,.19,p.y));
  float grain=noise(s*vec3(162.,14.,162.));
  vec3 c=mix(vec3(.997,.976,.911),vec3(.749,.56,.356),
      .143*fbm(q*28.)+.118*noise(q*173.)+stalk*(.072+.24*grain));
  float peel=smoothstep(-.006,-.001,d)*max(smoothstep(.15,.18,q.y),smoothstep(.424,.453,r));
  return mix(c,vec3(.43,.222,.109),peel);
}
${TAIL}`;

/* A fan and its neck share one field. The ribs follow its offset surface
   around the bend, so their attachment doesn't depend on the view normal. */
export const PLEUROTUS = `${HEAD}
#define BOUND 1.04
#define STEP .61
uniform vec4 uD;
const vec3 base=vec3(-.226,-.49,.022);
vec4 joint(int i){
  return i==0?vec4(-.095,.245,.012,1.):
         i==1?vec4(-.085,-.018,-.189,.84):vec4(-.044,-.038,.219,.73);
}
vec3 place(vec3 p,int i){
  vec4 j=joint(i);
  float a=i==0?.065:i==1?.898:-.871;
  float c=cos(a),s=sin(a);
  p=(p-j.xyz)/j.w;
  p.xz=mat2(c,s,-s,c)*p.xz;
  return p;
}
float lamellae(vec2 q,float edge,float level,float depth){
  float r=length(q), a=atan(q.y,q.x);
  float t=a*5.72958+.18*sin(4.*a+8.*r)+.073*sin(11.*a-9.*r)+.28;
  float u=abs(fract(t+.5)-.5), k=r*.174533;
  float g=u*k;
  float second=.186+.037*sin(13.*a+.7)+.023*sin(19.*a);
  float third=.374+.058*sin(15.*a)+.036*sin(27.*a);
  float d=min(g,min(max((.5-u)*k,second-r),max(abs(.25-u)*k,third-r)));
  return max(max(d-.00195,edge+.008),level-depth);
}
// x is flesh, y is blade, z measures distance back from the blade edge,
// w is the cap skin mask. The cut uses the same tissue coordinates.
vec4 oyster(vec3 p,int i){
  float r=length(p.xz);
  vec2 offset=p.xz-vec2(uD.x*.616,0.);
  float b=atan(offset.y,offset.x)+float(i)*1.23;
  float edge=length(offset*vec2(1.,1.105))-uD.x*(1.+.041*sin(4.*b+.7)+.022*sin(9.*b)+.009*sin(15.*b));
  float wave=.020*sin(b*5.+1.)+.009*sin(b*9.)+.005*sin(b*16.-.8);
  float top=.275*r-.515*r*r-.046*exp(-45.*r*r)
           +wave*smoothstep(-.205,.01,edge)+.041*p.z;
  float y=p.y-top;
  float thick=mix(.019,uD.y,smoothstep(.0,.38,-edge));
  float cap=smax(max(y,-y-thick),edge,.028);
  float drop=max(0.,-p.y-.08);
  vec2 axis=p.xz+vec2(.203*drop,0.);
  float stem=max(length(axis)-mix(uD.w,.067,smoothstep(.084,.259,-p.y)),
                 max(p.y+.077,-.285-p.y+.07*smoothstep(.018,.069,length(axis))));
  float flesh=smin(cap,stem,.105);
  float depth=uD.z*smoothstep(.003,.092,-edge)*(1.-smoothstep(.091,.25,-p.y));
  float g=lamellae(axis,edge,flesh,depth);
  g=max(g,max(y+thick*.57,-.24-p.y));
  float skin=(1.-smoothstep(.0,.019,-y))*(1.-smoothstep(.001,.022,cap));
  return vec4(flesh,g,depth-flesh,skin);
}
float stems(vec3 p){
  float d=1.;
  for(int i=0;i<3;i++){
    vec4 j=joint(i);
    vec3 a=j.xyz+vec3(-.038,-.231,i==0?.0:i==1?.033:-.033)*j.w;
    d=smin(d,seg(p,a,base,.067*j.w),.068);
  }
  return max(d,-.505-p.y+.009*noise(p*31.));
}
float map(vec3 p){
  float d=stems(p);
  for(int i=0;i<3;i++){
    vec3 q=place(p,i);
    float s=joint(i).w;
    float bound=max(length(q.xz-vec2(.255,0.))-.474,max(q.y-.102,-q.y-.34))*s;
    if(bound>.053){ d=min(d,bound); continue; }
    vec4 o=oyster(q,i);
    d=min(smin(d,o.x*s,.043),o.y*s);
  }
  return d;
}
vec3 colorAt(vec3 p,bool cut){
  vec3 q=p;
  float best=stems(p);
  vec4 o=vec4(best,1.,0.,0.);
  for(int i=0;i<3;i++){
    vec3 z=place(p,i);
    vec4 m=oyster(z,i);
    float d=min(m.x,m.y)*joint(i).w;
    if(d<best){ best=d; o=m; q=z; }
  }
  float fibre=noise(p*vec3(112.,9.,112.));
  vec3 cream=mix(vec3(.85,.772,.675),vec3(.995,.969,.898),.44+.37*fibre+.19*noise(p*76.));
  if(o.y<o.x && o.x>0.){
    if(cut) return cream*.917;
    float lip=1.-smoothstep(.0,.012,o.z);
    return mix(vec3(.756,.664,.538),vec3(1.13,1.095,.999),.27+.72*lip)*(.96+.07*noise(p*84.));
  }
  if(cut) return mix(cream*1.013,vec3(.493,.397,.322),o.w*o.w);
  if(o.w<=0.) return cream;
  float r=length(q.xz);
  float cloudy=fbm(q*9.);
  float streak=noise(vec3(q.xz/max(.02,r)*62.,r*9.));
  float tint=clamp(.04+.85*r+.39*(cloudy-.5)+.087*(streak-.5),0.,1.);
  vec3 c=mix(vec3(.318,.308,.309),vec3(.795,.686,.553),tint);
  float e=length((q.xz-vec2(uD.x*.616,0.))*vec2(1.,1.105));
  float margin=smoothstep(.332,.437,e+.032*(streak-.5)+.047*(cloudy-.5));
  specular=mix(.014,.22,o.w);
  return mix(cream,mix(c,cream,.73*margin)*(.969+.057*noise(q*113.)),o.w);
}
vec3 skin(vec3 p,vec3 n){ return colorAt(p,false); }
vec3 inside(vec3 p,float distanceToSkin){ return colorAt(p,true); }
${TAIL}`;

// A single layer of phialides on a vesicle. Coordinates are in vesicle
// radii. Search neighbouring latitudes, then the nearest file of spores
// on each. The number of spores never enters the cost of the march.
const KOJI_HEAD = /* glsl */ `
bool septum(vec3 p);
uniform vec4 uVesicle;
uniform vec4 uNuclei[NN];
float stalk(vec3 p){
  float t=clamp((p.y+.47)/(.47+uVesicle.y),0.,1.);
  float x=.021*sin(t*6.2831853);
  float width=.043-.008*sin(3.14159*t)+.018*smoothstep(.56,.9,t);
  return max(length(p.xz-vec2(x,0.))-width,max(-.47-p.y,p.y-uVesicle.y));
}
// Tissue indices: stipe, vesicle, phialide, conidium.
float radiate(vec3 p,out int tissue){
  float radius=uVesicle.w;
  vec3 q=(p-uVesicle.xyz)/radius;
  float r=length(q), shaft=stalk(p);
  float core=(r-1.)*radius;
  float d=smin(shaft,core,.047);
  tissue=shaft<core?0:1;
  // Skip the empty space below the bottom row and beyond the longest chain.
  float bound=max(r-3.42,-q.y-1.99);
  if(bound>.05) return min(d,bound*radius);
  if(r<.87) return d;
  // Shorter chains on the lower hemisphere leave a clear cone around
  // the stalk. Bound it before doing the angular lookup.
  if(q.y<-.81*r) return min(d,(-q.y-.78*r)*radius*.7);
  // Only the two bordering rows can reach this ray sample. Within each
  // row, the nearest meridian gives the chain, then h gives the spore.
  float base=floor(acos(clamp(q.y/r,-1.,1.))/.194);
  float turn=atan(q.z,q.x)/6.2831853;
  for(int k=ZERO;k<2;k++){
    float row=base+float(k);
    if(row>12.) break;
    float theta=row*.194, count=max(1.,floor(30.*sin(theta)+.5));
    // Keep the two labelled cells in the section plane.
    float shift=row==11.?.5:(row==5.?0.:fract(row*.617));
    float id=mod(floor(turn*count-shift+.5),count);
    bool anchor=(row==11. && id==12.) || (row==5. && id==0.);
    float variation=anchor?.5:hash(vec3(id,row,1.));
    float az=(id+shift+.21*(variation-.5))*6.2831853/count;
    if(!anchor) theta+=min(1.,row)*.045*(hash(vec3(row,id,2.))-.5);
    vec3 axis=vec3(sin(theta)*cos(az),cos(theta),sin(theta)*sin(az));
    float h=dot(q,axis);
    float across=length(q-h*axis);
    // A broad shoulder narrows to the point where the chain starts.
    float neck=1.42+.085*variation;
    float width=.084+.013*variation-.045*smoothstep(1.21,neck,h);
    float cell=length(vec2(across,h-clamp(h,.985,neck)))-width;
    if(cell*radius<d){ d=cell*radius; tissue=2; }
    float seed=hash(vec3(row,id,4.));
    float cluster=1.62*sin(5.*az+theta*4.);
    float beads=min(8.,floor(2.8+2.92*axis.y+3.5*seed+cluster));
    if(anchor) beads=row==5.?6.:0.;
    else if(seed<.073) continue;
    if(beads<1.) continue;
    float size=.106+.013*variation, pitch=1.97*size;
    float first=neck+.104;
    float index=clamp(floor((h-first)/pitch+.5),0.,beads-1.);
    float spore=length(vec2(across,h-first-index*pitch))-size;
    if(spore*radius<d){ d=spore*radius; tissue=3; }
  }
  // Limit the step across the border between two chains of unequal length.
  return min(d,(.047*r+.002)*radius);
}
vec3 kojiCut(vec3 p,float depth,bool wall,float grain){
  int tissue;
  float hd=radiate(p,tissue);
  if(hd<=depth+.0002 && tissue==3)
    return wall?vec3(.48,.495,.19):vec3(.916,.874,.57)*grain;
  if(wall) return vec3(.28,.415,.424);
  if(p.y<-.31){
    if(septum(p)) return vec3(.37,.47,.46);
    for(int i=ZERO;i<NN;i++){
      if(length(p-uNuclei[i].xyz)<uNuclei[i].w) return vec3(.64,.37,.48)*grain;
    }
  }
  if(tissue==2 && hd<=depth+.0002) return vec3(.941,.907,.711)*grain;
  return vec3(.88,.905,.844)*mix(1.,grain,.58);
}
vec3 kojiSkin(vec3 p,vec3 n,vec3 L,float rim,float glint,out float alpha){
  int tissue;
  radiate(p,tissue);
  float diffuse=clamp(dot(n,L)*.5+.5,0.,1.);
  float granular=noise(p*163.);
  if(tissue==0){
    alpha=clamp(.54+.42*rim+.4*glint,.0,1.);
    vec3 c=mix(vec3(.76,.818,.8),vec3(.19,.32,.34),rim);
    return mix(c+.1*dot(n,L)+.11*(granular-.5),vec3(1.),min(.96,glint));
  }
  vec3 radial=normalize(p-uVesicle.xyz);
  float sky=clamp(.54+.46*dot(radial,L),.0,1.);
  float reach=length(p-uVesicle.xyz)/uVesicle.w;
  float tint=fbm(radial*5.);
  if(tissue==3){
    alpha=.985;
    vec3 olive=mix(vec3(.594,.542,.296),vec3(.84,.851,.55),tint);
    float ambient=.53+.46*smoothstep(1.39,2.96,reach);
    return olive*ambient*(.272+.68*diffuse+.34*sky)+.088*glint+.056*granular;
  }
  alpha=.88+.09*rim;
  vec3 ivory=mix(vec3(.57,.665,.58),vec3(.916,.91,.672),smoothstep(1.,1.43,reach));
  return ivory*(.52+.39*diffuse+.18*sky)+.108*glint+.024*granular;
}
`;

// One intact sporangium and one exposed columella. The intact sac is
// solid, so its tightly packed spores need evaluating only on the plane.
const RHIZOPUS_HEAD = /* glsl */ `
uniform vec4 uSac, uDome, uExposed, uSizes, uLoose[LOOSE], uStems[6];
float dome(vec3 p,vec4 bulb,float height){
  vec3 q=p-bulb.xyz;
  q.y*=bulb.w/height;
  return (length(q)-bulb.w)*height/bulb.w;
}
float sac(vec3 p){
  vec3 q=p-uSac.xyz;
  q.y*=1.055;
  float r=length(q);
  if(abs(r-uSac.w)<.025) r+=.005*(noise(p*27.)-.5)+.002*(noise(p*113.)-.5);
  return (r-uSac.w)*.945;
}
float oval(vec3 q,vec3 axis,float seed){
  float h=dot(q,axis);
  float taper=seed<.19?clamp(h/uSizes.z,-1.,1.)*.22:0.;
  vec3 side=q-h*axis;
  return length(side*(1.+taper)+h*axis*(uSizes.w/uSizes.z))-uSizes.w;
}
float clinging(vec3 p,out float seed){
  float d=length(p-uExposed.xyz)-uExposed.w-3.6*uSizes.z;
  seed=0.;
  if(d>.012) return d;
  d=1.;
  for(int i=ZERO;i<LOOSE;i++){
    vec4 s=uLoose[i];
    vec3 q=p-s.xyz;
    if(dot(q,q)>(d+uSizes.z)*(d+uSizes.z)) continue;
    float a=6.2831853*s.w;
    vec3 axis=normalize(vec3(cos(a),sin(2.*a),sin(a)));
    float sp=oval(q,axis,s.w);
    if(sp<d){ d=sp; seed=s.w; }
  }
  return d;
}
// Horizontal position follows a cubic in height. Project the offset
// onto its normal plane to preserve the tube width through the bend.
float shaft(vec3 p,int i){
  vec4 a=uStems[i], b=uStems[i+1], control=uStems[i+2];
  float t=clamp((p.y-a.y)/(b.y-a.y),0.,1.);
  vec2 c=mix(a.xz,control.xy,t), d=mix(control.xy,control.zw,t), e=mix(control.zw,b.xz,t);
  vec2 lo=mix(c,d,t), hi=mix(d,e,t);
  vec2 q=p.xz-mix(lo,hi,t);
  vec2 slope=3.*(hi-lo)/(b.y-a.y);
  float projection=dot(q,slope);
  float r=mix(a.w,b.w,smoothstep(0.,.72,t));
  float side=sqrt(max(0.,dot(q,q)-projection*projection/(1.+dot(slope,slope))))-r;
  return max(side,max(a.y-p.y,p.y-b.y));
}
float sporangia(vec3 p,float tube){
  float open=smin(shaft(p,3),dome(p,uExposed,uSizes.y),.056);
  float closed=smin(shaft(p,0),sac(p),.037);
  float seed;
  return min(smin(tube,min(open,closed),.032),clinging(p,seed));
}
// Two offset lattices in a tilted frame give a close packing. Jitter
// the centres and vary the long axes to break up rows in the section.
float packedSpores(vec3 q){
  q.xy=mat2(.8,.6,-.6,.8)*q.xy;
  q.yz=mat2(.6,-.8,.8,.6)*q.yz;
  float pitch=2.47*uSizes.w, d=1.;
  for(int i=0;i<2;i++){
    float shift=.5*float(i);
    vec3 cell=floor(q/pitch+shift+.5)-shift;
    float seed=hash(cell);
    vec3 jitter=vec3(seed,hash(cell+19.),hash(cell-5.))-.5;
    vec3 axis=normalize(jitter+vec3(.02,.06,.15));
    d=min(d,oval(q-pitch*(cell+.145*jitter),axis,seed));
  }
  return d;
}
vec3 sporeCut(float d,float grain){
  if(d>-.12*uSizes.w) return vec3(.267,.209,.151);
  if(d>-.24*uSizes.w) return vec3(.88,.795,.646);
  return vec3(.685,.593,.483)*grain;
}
vec3 rhizopusCut(vec3 p,float depth,bool wall,float grain){
  vec3 fill=vec3(.906,.877,.787)*mix(1.,grain,.48);
  vec3 line=vec3(.367,.303,.252);
  float shell=sac(p);
  if(shell<=.0003){
    float bulb=smin(dome(p,uDome,uSizes.x),shaft(p,0),.065);
    if(bulb<0.) return bulb>-.005?line:fill;
    if(shell>-.007) return vec3(.194,.151,.118);
    float sp=packedSpores(p-uSac.xyz);
    return sp<0.?sporeCut(sp,grain):vec3(.355,.288,.212)*grain;
  }
  float seed;
  float sp=clinging(p,seed);
  if(sp<=depth+.0002) return sporeCut(sp,grain);
  return wall?line:fill;
}
vec3 rhizopusSkin(vec3 p,vec3 n,vec3 L,float rim,float glint,out float alpha){
  float light=clamp(.54+.46*dot(n,L),0.,1.);
  float grain=noise(p*370.);
  alpha=1.;
  if(sac(p)<.002){
    float relief=.53*grain+.47*noise(p*121.);
    vec3 c=mix(vec3(.104,.079,.073),vec3(.375,.297,.249),relief);
    float sheen=pow(light,5.)*(.4+.65*relief);
    return c*(.31+light*.83)+vec3(.85,.897,1.)*(.154*sheen+.096*rim*relief)
             +.21*smoothstep(.72,.93,grain)*light;
  }
  float seed;
  if(clinging(p,seed)<.0005){
    vec3 q=p*233.;
    float ridges=noise(q*vec3(1.5,.44,1.2)+noise(q*.36)*1.4);
    float ao=smoothstep(.096,.19,length(p-uExposed.xyz));
    vec3 c=mix(vec3(.711,.653,.559),vec3(.954,.911,.773),seed);
    return c*(.21+.85*light)*(.70+.33*ao)+.075*glint+.18*(ridges-.5);
  }
  float node=1.-smoothstep(.331,.423,length(p.xz));
  float root=node*(1.-smoothstep(-.588,-.46,p.y))*smoothstep(-.219,-.158,p.z);
  float stalk=smoothstep(-.48,-.365,p.y);
  if(p.y<-.285) stalk*=1.-smoothstep(.028,.089,min(shaft(p,0),shaft(p,3)));
  float tip=smoothstep(.148,.319,length(p-vec3(.0,-.49,.0)));
  vec3 base=mix(vec3(.727,.784,.749),vec3(.618,.464,.328),stalk);
  base=mix(base,vec3(.83,.728,.594),stalk*smoothstep(-.13,.33,p.y));
  base=mix(base,mix(vec3(.481,.407,.325),vec3(.865,.809,.693),tip),root);
  vec3 edge=mix(vec3(.212,.337,.336),vec3(.286,.188,.12),max(stalk,root));
  float domeTone=1.-smoothstep(-.003,.01,dome(p,uExposed,uSizes.y));
  base=mix(base,vec3(.459,.336,.234),domeTone);
  vec3 c=mix(base,edge,.84*rim)+.29*(light-.5)+.08*(grain-.5);
  alpha=clamp(.55+.42*rim+.42*glint+.24*stalk+.27*root,.0,1.);
  return mix(c,vec3(.99,.965,.909),min(.83,glint*(.78-.29*stalk-.32*root)));
}
`;

// Each phialide and its chain share an axis. Measure the nearest oval
// along the bent chain instead of marching every spore independently.
const PAECILOMYCES_HEAD = /* glsl */ `
uniform vec4 uPhialide[NF], uDirection[NF], uConidium[NF];
vec2 whorls(vec3 p){
  vec2 d=vec2(1.);
  for(int i=ZERO;i<NF;i++){
    vec3 q=p-uPhialide[i].xyz, axis=uDirection[i].xyz;
    float along=dot(q,axis), neck=uPhialide[i].w;
    vec4 size=uConidium[i];
    float pitch=size.y, count=uDirection[i].w;
    float next=along-neck;
    float t=clamp(next/(pitch*count),0.,1.);
    vec3 lateral=q-axis*along-vec3(axis.y,-axis.x,0.)*size.w*t*t;
    float r=length(lateral);
    // An inflated foot tapers quickly into a long, narrow neck.
    float width=size.z, halfBase=.266*neck;
    float bulb=length(vec2(r,(along-halfBase)*(width/halfBase)))-width;
    float stem=length(vec2(r,max(0.,max(.37*neck-along,next))))-.253*width;
    d.x=min(d.x,smin(bulb,stem,.37*width));
    // Slightly truncated poles meet at a shared face between neighbours.
    float n=clamp(floor(next/pitch),0.,count-1.);
    float z=abs(next-(n+.5)*pitch);
    float radius=size.x*(1.+.097*sin(2.17*t*count+float(i)*7.3));
    float oval=length(vec2(r,z*(radius/(.523*pitch))))-radius;
    d.y=min(d.y,max(oval,z-.5*pitch));
  }
  return d;
}
`;

// Trunk radius, wall thickness, septum half-thickness and z extent are
// model parameters. A zero pore radius gives an uninterrupted cross-wall.
export const HYPHAE = (segments: number, septa: number, chains: number, group: number, head?: { nuclei: number } | { flat: number; loose: number } | { phialides: number }) => `${HEAD}
#define GLASS
#define BOUND 1.55
${head && "phialides" in head ? `#define PAECILOMYCES
#define NF ${head.phialides}
#define STEP .76
${PAECILOMYCES_HEAD}` : head && "loose" in head ? `#define RHIZOPUS
#define LOOSE ${head.loose}
#define FLAT ${head.flat}
#define STEP .75
${RHIZOPUS_HEAD}` : head ? `#define KOJI
#define NN ${head.nuclei}
#define STEP .78
${KOJI_HEAD}` : "#define STEP .91"}
#define NS ${segments}
#define GROUP_SIZE ${group}
#define NG ${Math.ceil(segments / group)}
#if NG > 1
uniform vec4 uLo[NG], uHi[NG];
#endif
#define NP ${septa}
#define NC ${chains}
uniform vec4 uMorph;
#if NC > 0
// Query just the nearest bead and the connecting neck on each chain.
uniform vec4 uFirst[NC], uAxis[NC];
float spores(vec3 p){
  float d=1e3;
  for(int i=ZERO;i<NC;i++){
    vec3 q=p-uFirst[i].xyz, axis=uAxis[i].xyz;
    float r=uFirst[i].w, pitch=2.08*r;
    float along=clamp(dot(q,axis)/pitch,0.,uAxis[i].w-1.);
    float bead=length(q-axis*(floor(along+.5)*pitch))-r;
    float neck=length(q-axis*(along*pitch))-.32*r;
    d=min(d,smin(bead,neck,.24*r));
  }
  return d;
}
#endif
uniform vec4 uKnot[NS+1], uTangent[NS+1];
#if NP > 0
uniform vec4 uP[NP]; uniform vec4 uQ[NP];
#endif
float map(vec3 p){
  float d=1e3;
#ifdef KOJI
  if(p.y<-.625) return -.607-p.y;
  if(p.y>-.305){
    int tissue;
    d=radiate(p,tissue);
    return min(d,p.y+.418);
  }
#endif
  for(int g=ZERO;g<NG;g++){
#if NG > 1
    vec3 box=max(uLo[g].xyz-p,p-uHi[g].xyz);
    float lower=max(box.x,max(box.y,box.z));
    // Outside a group's box the distance to it is a conservative step.
    // Near the skin use the exact field, including the junction fillet.
    if(lower>uMorph.x){
      d=min(d,lower);
      continue;
    }
#endif
    for(int j=ZERO;j<GROUP_SIZE;j++){
      int i=g*GROUP_SIZE+j;
      if(i>=NS) break;
      vec4 ta=uTangent[i];
      if(ta.w==0.) continue;
      vec4 a=uKnot[i], b=uKnot[i+1];
      vec3 q=p-a.xyz, chord=b.xyz-a.xyz;
      float t=clamp(dot(q,chord)/(ta.w*ta.w),0.,1.);
      // Hermite centreline in Horner form. Correct the chord projection
      // along the local tangent before measuring distance to the curve.
      vec3 v=ta.w*ta.xyz, w=ta.w*uTangent[i+1].xyz;
      vec3 c=3.*chord-2.*v-w, h=v+w-2.*chord;
      vec3 velocity=v+t*(2.*c+t*3.*h);
      vec3 offset=q-t*(v+t*(c+t*h));
      t=clamp(t+dot(offset,velocity)/dot(velocity,velocity),0.,1.);
      vec3 delta=q-t*(v+t*(c+t*h));
#ifdef RHIZOPUS
      if(i<FLAT) delta.y*=1.24;
#endif
      float segment=length(delta)-mix(abs(a.w),b.w,smoothstep(0.,1.,t));
      // A smooth union only at branch origins avoids beads on the path.
      d=a.w<0.?smin(d,segment,.31*uMorph.x):min(d,segment);
    }
  }
#ifdef PAECILOMYCES
  // Gentle variations in the width of the broad, septate filaments.
  if(abs(d)<.036) d+=.0046*(noise(p*27.)-.5)*smoothstep(.16,.29,-p.y);
  if(p.y<-.225) return min(d,-.2-p.y);
  vec2 cells=whorls(p);
  d=min(smin(d,cells.x,.003),cells.y);
#elif NC > 0
  d=min(d,spores(p));
#elif defined(RHIZOPUS)
  d=sporangia(p,d);
#elif defined(KOJI)
  d=min(smin(d,stalk(p),.022),-.09-p.y);
#endif
  return d;
}
#if NP > 0
bool septum(vec3 p){
  for(int i=ZERO;i<NP;i++){
    vec3 q=p-uP[i].xyz;
    float h=dot(q,uQ[i].xyz), r=length(q-h*uQ[i].xyz);
    if(abs(h)<uMorph.z && r<uP[i].w && r>=uQ[i].w) return true;
  }
  return false;
}
#endif
vec3 inside(vec3 p,float distanceToSkin){
  bool wall=distanceToSkin > -uMorph.y;
  float grain=.90+.16*noise(p*(6.76/uMorph.x));
#ifdef PAECILOMYCES
  vec2 cells=whorls(p);
  if(cells.y<=.00018) return cells.y>-.0024?vec3(.552,.368,.159):vec3(.986,.857,.574)*grain;
  if(cells.x<=.00018) wall=distanceToSkin>-.0022;
  if(wall) return vec3(.36,.345,.254);
  return septum(p)?vec3(.48,.419,.274):vec3(.945,.922,.806)*grain;
#elif defined(RHIZOPUS)
  return rhizopusCut(p,distanceToSkin,wall,grain);
#elif defined(KOJI)
  return kojiCut(p,distanceToSkin,wall,grain);
#elif NC > 0
  if(spores(p)<=0.) return wall?vec3(.8,.37,.105):vec3(1.,.81,.52)*grain;
  if(wall) return vec3(.30,.43,.46);
  return septum(p)?vec3(.39,.52,.52):vec3(.87,.89,.85)*grain;
#else
  if(wall) return vec3(.44,.52,.40);
  return septum(p)?vec3(.90,.60,.18):vec3(.80,.84,.72)*grain;
#endif
}
// Intersect each septum analytically. A continuous optical depth avoids
// popping between zero and one volume samples at grazing angles.
float opacity=1.;
vec3 glass(vec3 p,vec3 n,vec3 rd,vec3 L,float facing){
  vec3 ray=refract(rd,n,.922);
  float density=0.;
  vec3 scatter=vec3(0.);
#if NP > 0
  for(int i=ZERO;i<NP;i++){
    vec3 q=uP[i].xyz-p, axis=uQ[i].xyz;
    // Closest point on the ray to a finite septal disk, including edge-on.
    float c=dot(axis,ray), h=dot(q,axis), t=dot(q,ray);
    t+=c*(h-c*t)/(c*c+.042);
    vec3 rel=q-ray*t;
    float z=abs(dot(rel,axis)), r=length(rel-axis*dot(rel,axis));
    float a=(1.-smoothstep(.55,1.65,z/uMorph.z))*(1.-smoothstep(.63,.91,r/uP[i].w))
            *smoothstep(.0,.35,t/uMorph.x)*(1.-smoothstep(1.55,2.7,t/uMorph.x));
    if(uQ[i].w>0.) a*=smoothstep(.87,1.12,r/uQ[i].w);
    a*=1.-smoothstep(-.005,.005,plane(p+ray*t));
    scatter+=a*vec3(.86,.602,.254);
    density+=a;
  }
#endif
  float rim=1.-smoothstep(.06,.73,facing);
  float stripe=exp(-144.*(facing-.57)*(facing-.57));
  vec3 reflection=reflect(rd,n);
  float softbox=pow(max(0.,dot(reflection,L)),8.);
  float strip=pow(max(0.,1.-abs(dot(reflection,normalize(uInv[0].xyz))-.36)),15.);
  float glint=.82*softbox+.53*strip+.38*stripe;
  vec3 c=mix(vec3(.582,.764,.733),vec3(.167,.35,.362),rim);
#ifdef PAECILOMYCES
  vec2 cells=whorls(p);
  if(cells.y<.00045){
    float light=.5+.5*dot(n,L);
    vec3 gold=mix(vec3(.549,.394,.183),vec3(1.,.957,.654),light);
    float mottling=fbm(p*138.)+.57*noise(p*23.)-.785;
    c=mix(gold,vec3(.487,.345,.151),.91*rim)+.147*mottling;
    opacity=.86+.12*rim;
    return mix(c,vec3(1.,.986,.882),min(.76,.83*glint));
  }
  float glancing=pow(1.-facing,1.55);
  c=mix(vec3(.771,.76,.702),vec3(.287,.25,.154),.71*rim+.29*glancing);
  c+=.143*dot(n,L)+.189*(fbm(p*174.)-.5);
  if(cells.x<.00045) c+=vec3(.067,.051,.008);
  glint=.79*softbox+.43*strip+.46*stripe;
  scatter=density*vec3(.307,.25,.131);
#elif defined(RHIZOPUS)
  return rhizopusSkin(p,n,L,rim,glint,opacity);
#elif defined(KOJI)
  if(p.y>-.417) return kojiSkin(p,n,L,rim,glint,opacity);
  c=mix(vec3(.746,.809,.793),vec3(.195,.305,.326),rim);
  scatter=density*vec3(.355,.446,.445);
#elif NC > 0
  c=mix(vec3(.73,.79,.80),vec3(.196,.291,.328),rim);
  if(spores(p)<.0006){
    c=mix(vec3(1.,.674,.29),vec3(.76,.316,.09),rim);
    opacity=.94;
    return mix(c+.11*dot(n,L),vec3(1.,.94,.79),min(.84,glint*.7));
  }
  scatter=density*vec3(.31,.42,.47);
#endif
  c+=.069*dot(n,L)+.075*(noise(p*108.)-.5);
  c=mix(c,scatter/max(density,.001),.79*(1.-exp(-1.82*density)));
  c=mix(c,vec3(.967,1.,.99),min(1.,glint));
  opacity=clamp(.51+.41*rim+.31*density+.46*glint,.0,1.);
#ifdef PAECILOMYCES
  opacity=min(1.,opacity+.14);
#endif
  return c;
}
${TAIL}`;
