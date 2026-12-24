import * as THREE from "three";
import type { V3 } from "./models";

// One unit is the MN mean stem length. The photographic variation in
// height, spread and cap size is illustrative, including the short outer stems.
const radius = 2.89 / (2 * 158.74);
const dome = 11.57 / (2 * 158.74), thickness = 2.79 / 158.74;
const baseY = -.542;
export type Enoki = { root: V3; top: V3; crown: number; phase: number; tilt: number; lean: number; light: number };

export function enokiBunch(): Enoki[] {
  let seed = 984;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  // Sample the same bends as path() below. A short mushroom needs
  // room for its cap amongst the stems of its taller neighbours.
  function point({root, top, phase:a, crown}: Enoki, y: number) {
    const t=Math.min(1,(y-root[1])/(top[1]+.005*crown-root[1]));
    const s=t*(.47+.53*t), w=t*(1-t), drift=Math.sin(t*4.5-.4);
    return [
      root[0]+s*(top[0]-root[0])+w*(.03*Math.sin(a+t*8.3)+.012*Math.cos(a-16*t)-.084*drift),
      top[2]===0 ? 0 : root[2]+s*(top[2]-root[2])+w*(.03*Math.cos(a+t*6.9)+.012*Math.sin(a+17*t)+.034*drift),
    ] as const;
  }
  function samples(item: Enoki) {
    const path = [];
    for (let h=.16;h<item.top[1]-baseY;h+=.068) path.push(point(item,baseY+h));
    return path;
  }
  type Placed = { stem: Enoki; path: ReturnType<typeof samples> };
  function fits(candidate: Placed, neighbour: Placed) {
    const item=candidate.stem, other=neighbour.stem;
    const [short,tall]=item.top[1]<other.top[1] ? [item,other] : [other,item];
    const rootGap=(short.root[0]-tall.root[0])**2+(short.root[2]-tall.root[2])**2;
    const [x,y,z]=short.top;
    const dy=tall.top[1]-y;
    if ((x-tall.top[0])**2+(z-tall.top[2])**2+3.5*dy*dy < (1.05*dome*(short.crown+tall.crown))**2) return false;
    const [px,pz]=point(tall,y+.008*short.crown);
    if ((px-x)**2+(pz-z)**2 < (1.048*dome*short.crown+radius+.0008)**2) return false;
    if (rootGap>.086**2) return true;
    for (let j=0; j<Math.min(candidate.path.length,neighbour.path.length);j++) {
      const [sx,sz]=candidate.path[j]!, [tx,tz]=neighbour.path[j]!;
      if ((sx-tx)**2+(sz-tz)**2 < (1.94*radius)**2) return false;
    }
    return true;
  }
  const count = 174, placed: Placed[] = [];
  for (let i=0; i<count; i++) {
    const a=2.39996323*i, t=Math.sqrt(i/count), x=t*Math.cos(a), z=t*Math.sin(a);
    const root: V3 = [.143*x+.002*(random()-.5), baseY+.002*(random()-.5), i ? .138*z+.002*(random()-.5) : 0];
    const short = t>.55 && random()<.325;
    const nearby=placed.filter(({stem})=>(root[0]-stem.root[0])**2+(root[2]-stem.root[2])**2<=.102**2);
    for (let attempt=0; attempt<92; attempt++) {
      const flare = .285+.038*(random()-.5)+.074*Math.max(0,t-.76);
      const tx=x*flare+.055*(random()-.5)+.024*Math.sin(4*z);
      const tz=i ? z*flare*.942+.051*(random()-.5)+.017*Math.sin(3.4*x) : 0;
      const height=1.036-.071*t*t+.128*(random()-.5)+.034*x-.018*z-(short ? .087+.186*random() : 0);
      const crown=(.74+.386*random())*(short ? .65 : .96+.089*(1.-t));
      const item: Enoki = { root, top: [tx,baseY+height,tz], crown, phase: random()*Math.PI*2,
        tilt: -.18*x+.33*(random()-.5), lean: -.2*z+.39*(random()-.5), light: 1 };
      const candidate={stem:item,path:samples(item)};
      if (nearby.every(other=>fits(candidate,other))) {
        placed.push(candidate);
        break;
      }
    }
  }
  const bunch=placed.map(({stem})=>stem);
  for (const item of bunch) {
    let cover=0;
    for (const other of bunch) {
      const dy=other.top[1]-item.top[1];
      if (dy<=0) continue;
      const dx=other.top[0]-item.top[0], dz=other.top[2]-item.top[2];
      cover+=Math.exp(-186*(dx*dx+dz*dz)-9*dy);
    }
    item.light=.581+.419*Math.exp(-.783*cover);
  }
  return bunch;
}

// A single draw sweeps the stems and places a tight ray-marching box
// around each cap. Only pixels in those boxes evaluate the tiny gills.
export function enokiGeometry(items: Enoki[]) {
  const geo=new THREE.InstancedBufferGeometry();
  const points: number[]=[], indices: number[]=[];
  const around=20, along=72, stride=around+3;
  for (let i=-1;i<=along+1;i++) {
    const h=Math.max(0,Math.min(i,along))/along;
    // The last two vertices close the cut arc with a strip on the plane.
    for (let j=0;j<=around;j++) points.push(j/around,h,i<0 || i>along ? -1 : 0);
    points.push(1,h,1, 0,h,1);
    if (i<0) continue;
    for (let j=0;j<stride-1;j++) {
      if (j===around) continue;
      const k=i*stride+j;
      indices.push(k,k+1,k+stride,k+1,k+stride+1,k+stride);
    }
  }
  const box = new THREE.BoxGeometry(2,2,2);
  const first=points.length/3;
  const pos=box.getAttribute("position");
  for (let i=0;i<pos.count;i++) points.push(pos.getX(i),pos.getY(i),3+pos.getZ(i));
  for (const index of box.index!.array) indices.push(first+index);
  box.dispose();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  geo.setIndex(indices);
  const roots: number[]=[], heads: number[]=[], tilts: number[]=[];
  for (const item of items) {
    roots.push(...item.root,item.phase);
    heads.push(...item.top,item.crown);
    tilts.push(item.tilt,item.lean,item.light,radius);
  }
  geo.setAttribute("root",new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
  geo.setAttribute("head",new THREE.InstancedBufferAttribute(new Float32Array(heads),4));
  geo.setAttribute("tilt",new THREE.InstancedBufferAttribute(new Float32Array(tilts),4));
  geo.instanceCount=items.length;
  return geo;
}

export const enokiVertex = /* glsl */ `
uniform float uCut;
in vec4 root, head, tilt;
flat out vec4 vHead, vTilt;
flat out float vPhase, vCap;
out vec3 vPoint, vNormal;
out vec4 vStem;
vec2 path(float t){
  float a=root.w;
  float w=t*(1.-t);
  vec2 wave=.03*vec2(sin(a+t*8.3),cos(a+t*6.9))+.012*vec2(cos(a-16.*t),sin(a+17.*t));
  vec2 drift=vec2(-.084,.034)*sin(t*4.5-.4);
  if(head.z==0.){ wave.y=0.; drift.y=0.; }
  return mix(root.xz,head.xz,t*(.47+.53*t))+w*(wave+drift);
}
void main(){
  vHead=head; vTilt=tilt; vPhase=root.w;
  vCap=step(1.5,position.z);
  if(vCap>0.){
    vPoint=head.xyz+(position-vec3(0.,0.,3.))*vec3(.04,.037,.04)*head.w;
    vNormal=vec3(0.); vStem=vec4(0.);
  } else {
    float t=position.y;
    vec2 center=path(t);
    float y=mix(root.y,head.y+.005*head.w,t);
    float joined=1.-smoothstep(.006,.113+.071*sin(root.w),t);
    vec2 radius=tilt.w*(1.+joined*(vec2(.963,.534)+.18*sin(root.w*20.+t*56.)));
    float clip=(uCut-center.y)/radius.y;
    float halfAngle=acos(clamp(-clip,-1.,1.));
    float a=(2.*position.x-1.)*halfAngle;
    vec2 radial=vec2(sin(a),-cos(a));
    vec2 q=center+radius*radial;
    if(position.z<0.) q=vec2(center.x,center.y+min(0.,uCut-center.y));
    if(clip<=-1.) q=vec2(center.x,uCut);
    vPoint=vec3(q.x,y,min(uCut,q.y));
    vec2 slope=(path(t+.003)-path(t-.003))/(.006*(head.y-root.y));
    vNormal=normalize(vec3(radial.x,-dot(slope,radial),radial.y));
    vStem=vec4(t,position.z,joined,clip);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(vPoint,1.);
}`;

export const enokiFragment = /* glsl */ `
precision highp float;
uniform mat4 projectionMatrix;
uniform float uCut;
uniform bool uMoving;
flat in vec4 vHead, vTilt;
flat in float vPhase, vCap;
in vec3 vPoint, vNormal;
in vec4 vStem;
out vec4 frag;
const float radius=${dome}, height=${thickness};
float hash(vec3 p){
  p=fract(p*.3183099+.1)*17.;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
vec3 lit(vec3 n,vec3 c,vec3 eye,float light,float gloss){
  vec3 key=normalize(vec3(-.81,1.,.57));
  n=normalize(mat3(viewMatrix)*n);
  vec3 v=normalize(mat3(viewMatrix)*eye);
  float direct=max(0.,dot(n,key));
  float rim=max(0.,dot(n,normalize(vec3(.91,.33,-.4))));
  vec3 bounced=mix(vec3(.655,.549,.439),vec3(.612,.667,.717),.5+.5*n.y);
  vec3 col=c*(bounced+.437*direct+.21*rim*rim)*light;
  float highlight=max(dot(normalize(key+v),n),0.);
  col+=light*gloss*(.265*pow(highlight,27.)+1.05*pow(highlight,146.));
  vec3 extra=max(col-.901,0.);
  return min(col,vec3(.901))+extra/(1.+extra*9.8);
}
vec3 axisFrame(vec3 point){
  vec3 q=(point-vHead.xyz)/vHead.w;
  q.y-=dot(q.xz,vTilt.xy);
  q.xz*=vec2(1.+.047*sin(vPhase),1.-.038*cos(2.*vPhase));
  return q;
}
// Cap thickness spans the centre. Between stem and turned rim the
// underside curves upward to leave room for two tiers of short gills.
float field(vec3 p,out float lip){
  float r=length(p.xz), t=r/radius;
  float neck=vTilt.w/vHead.w;
  float dome=(length(vec2(t,(p.y-.0026)/(height-.0026)))-1.)*(height-.0026);
  float roof=.0068-.0078*smoothstep(.49,.976,t);
  float bottom=roof-p.y;
  float flesh=max(dome,mix(-p.y,bottom,smoothstep(neck,neck+.002,r)));
  float a=atan(p.z,p.x)+vPhase;
  float arc=abs(fract(2.546479*a+.041*sin(3.*a+t*5.))-.5);
  float space=r*.392699;
  float blade=min(arc*space,max((.5-arc)*space,.52*radius-r));
  blade=min(blade,max(abs(.25-arc)*space,.734*radius-r));
  lip=p.y-.0021*(1.-smoothstep(neck,neck+.004,r))+.0007*sin(3.14*t);
  float plate=max(blade-.00054,max(neck*.955-r,max(r-.0348,max(-lip,p.y-roof-.00045))));
  return min(flesh,plate);
}
float distanceAt(vec3 p){
  float lip;
  return field(axisFrame(p),lip);
}
vec3 cutFace(vec3 p){
  return vec3(.993,.963,.896)*(.951+.058*noise(p*622.));
}
void main(){
  gl_FragDepth=gl_FragCoord.z;
  vec3 ray=normalize(vPoint-cameraPosition);
  if(vCap<.5){
    float t=vStem.x;
    if(vStem.y>.5){
      frag=vec4(cutFace(vPoint),1.);
      return;
    }
    if(vStem.y<-.001){
      if(t>.5){frag=vec4(cutFace(vPoint),1.);return;}
      frag=vec4(vec3(.995,.869,.641)*(.743+.009*sin(vPhase*3.)+.144*noise(vPoint*441.)+.207*noise(vPoint*68.)),1.);
      return;
    }
    float fibre=noise(vec3(vNormal.xz*11.,vPoint.y*11.));
    float patchiness=noise(vPoint*vec3(216.,15.,216.));
    vec3 c=mix(vec3(.999,.975,.916),vec3(.965,.834,.619),.891*vStem.z);
    c*=.893+.128*fibre+.109*patchiness;
    float reach=length(vPoint.xz);
    float shell=smoothstep(.058,.168+.135*t*t,reach);
    float crown=smoothstep(.88,1.,t);
    float fill=.491+.587*shell-.181*crown+.087*cos(3.*vPhase);
    fill=mix(fill,.751+.193*shell,vStem.z);
    fill=mix(max(fill,.889),fill,smoothstep(0.,.067,uCut-vPoint.z));
    fill*=1.-.16*max(0.,dot(normalize(mat3(viewMatrix)*vNormal),normalize(vec3(-.81,1.,.57))));
    frag=vec4(lit(vNormal,c,-ray,fill,.048),1.);
    return;
  }
  if(!gl_FrontFacing) discard;
  vec3 p=vPoint;
  bool cut=p.z>uCut;
  if(cut){
    if(ray.z>=0.) discard;
    p+=ray*((uCut-p.z)/ray.z);
  }
  float lip=0., d=1.;
  float eps=uMoving?.00021:.000066;
  for(int i=0;i<92;i++){
    d=field(axisFrame(p),lip)*vHead.w;
    if(d<eps) break;
    cut=false;
    p+=ray*max(.625*d,.00013);
    if(abs(p.y-vHead.y)>.0371*vHead.w || length(p.xz-vHead.xz)>.057*vHead.w) discard;
  }
  if(d>=eps || p.z>uCut+.000001) discard;
  vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_FragDepth=.5+.5*clip.z/clip.w;
  vec3 q=axisFrame(p);
  if(cut){
    frag=vec4(cutFace(p)*mix(vec3(1.,.873,.723),vec3(1.),smoothstep(.0,.006,q.y)),1.);
    return;
  }
  vec2 k=vec2(1.,-1.);
  float e=.00019;
  vec3 n=normalize(k.xyy*distanceAt(p+k.xyy*e)+k.yyx*distanceAt(p+k.yyx*e)
                 +k.yxy*distanceAt(p+k.yxy*e)+k.xxx*distanceAt(p+k.xxx*e));
  float grain=noise(p*404.);
  float mottling=noise(p*79.);
  float light=vTilt.z*1.074;
  vec3 c=mix(vec3(.949,.876,.739),vec3(.999,.99,.97),.49*mottling+.46);
  c*=.971+.046*grain;
  float gloss=.352;
  if(q.y<.00691 && n.y<.22 && length(q.xz)<.0348){
    float edge=exp(-max(0.,lip)*568.);
    c=mix(vec3(.781,.631,.462),vec3(1.,.95,.833),edge);
    light=.851+.192*edge;
    gloss=.032;
  }
  frag=vec4(lit(n,c,-ray,light,gloss),1.);
}`;
