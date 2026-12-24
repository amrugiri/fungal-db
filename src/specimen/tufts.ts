import * as THREE from "three";
import { FAN_SURFACE } from "./fan";

// Tapered, camera-facing strips share a root patch and lean in loose
// tufts. The cap provides their actual depth from all four directions.
const vertex = /* glsl */ `
${FAN_SURFACE}
uniform float uCut;
in vec4 root;
in vec4 fibre;
out vec3 tone;
out float depth;
void main(){
  vec2 cap=fanSurface(root.xy);
  if(cap.y>-.0006 || root.y>uCut){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float t=position.y;
  vec3 start=vec3(root.x,cap.x-.002,root.y);
  float angle=root.z+.44*sin(42.*root.x+8.*root.y);
  float reach=root.w;
  vec3 lean=vec3(sin(angle),fibre.z,cos(angle));
  vec3 bend=vec3(.36*cos(angle),.52,-.36*sin(angle));
  bend.xz*=fibre.x*2.-1.;
  vec3 p=start+reach*t*(lean+(1.-t)*bend);
  p.xz+=.112*reach*t*sin(8.*t+root.z)*vec2(cos(angle),-sin(angle));
  vec3 axis=normalize(lean+(1.-2.*t)*bend);
  vec3 across=normalize(cross(axis,cameraPosition-p));
  p+=across*(position.x*fibre.y*(1.-.84*t));
  depth=p.z;
  vec3 key=normalize(vec3(-.82,1.,.59));
  vec2 slope=vec2(fanSurface(root.xy+vec2(.012,0.)).x,fanSurface(root.xy+vec2(0.,.012)).x)-cap.x;
  vec3 normal=normalize(vec3(-slope.x,.012,-slope.y));
  float light=dot(normalize(mat3(viewMatrix)*(normal+.35*lean)),key);
  float shade=.552+.28*t+.285*light+.215*(fibre.w-.5)+.063*(fibre.x-.5);
  tone=mix(vec3(1.,.971,.928),vec3(.934,.96,.997),.54*t+.44*fibre.w)*shade;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const fragment = /* glsl */ `
uniform float uCut;
in vec3 tone;
in float depth;
out vec4 frag;
void main(){
  if(depth>uCut) discard;
  vec3 high=max(tone-.91,0.);
  frag=vec4(min(tone,vec3(.91))+high/(1.+high*9.),1.);
}`;

export function makeTufts(cut: THREE.IUniform) {
  const geo = new THREE.InstancedBufferGeometry();
  const points: number[] = [], indices: number[] = [];
  for (let i=0; i<=4; i++) {
    points.push(-1,i/4,0, 1,i/4,0);
    const a=2*i;
    if (i) indices.push(a-2,a-1,a,a,a-1,a+1);
  }
  geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  geo.setIndex(indices);
  let seed=401;
  const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const roots: number[] = [], fibres: number[] = [];
  for (let i=0; i<13000; i++) {
    const x=1.27*(random()-.5), z=.924*(random()-.5);
    const angle=Math.atan2(x,z+.19)+2.4*(random()-.5);
    const length=.012+.034*random()**2;
    const shade=random();
    for (let j=0; j<7; j++) {
      const dx=.017*(random()-.5), dz=.017*(random()-.5);
      roots.push(x+dx,z+dz,angle+.53*(random()-.5),length*(.62+.59*random()));
      fibres.push(random(),.00057+.00113*random(),.31+.72*random(),shade);
    }
  }
  geo.setAttribute("root",new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
  geo.setAttribute("fibre",new THREE.InstancedBufferAttribute(new Float32Array(fibres),4));
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide, uniforms: { uCut: cut }, blending: THREE.NoBlending,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled=false;
  mesh.renderOrder=1;
  return {
    mesh,
    detail(sharp: boolean) { geo.instanceCount=sharp ? roots.length/4 : 21700; },
    dispose() { material.dispose(); geo.dispose(); },
  };
}
