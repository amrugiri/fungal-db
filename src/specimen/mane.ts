// One swept mesh shared by the whole curtain. The GPU clips just the
// rings it draws, so a ray never has to test a list of neighbouring spines.
import * as THREE from "three";
import type { Model } from "./models";

const vertex = /* glsl */ `
uniform float uCut;
in vec4 root, span, bend, shade;
out float vShade;
out vec3 vNormal, vPoint;
out vec4 vTone;
float taper(float t){ return sqrt(max(0.,1.-t*t*t*t*t*t))*(.99-.454*t); }
float arch(float t){ return t*(1.-t); }
void main(){
  float t=1.-pow(1.-position.y,1.52);
  vec3 axis=normalize(span.xyz);
  vec3 across=normalize(vec3(-axis.y,axis.x,0.));
  vec3 depth=cross(axis,across);

  // Clip each circular ring to its surviving arc. The extra strip
  // between the two ends of the arc closes the section on the plane.
  // A spine whose entire embedded root was removed is also removed.
  if(root.z-.99*root.w*depth.z>uCut){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float width=root.w*depth.z;
  if(root.z+t*span.z+bend.z*arch(t)-width*taper(t)>uCut){
    // Collapse all rings beyond the cut onto the final surviving point.
    float lo=0., hi=1.;
    for(int i=0;i<12;i++){
      float mid=.5*(lo+hi);
      if(root.z+mid*span.z+bend.z*arch(mid)-width*taper(mid)>uCut) hi=mid;
      else lo=mid;
    }
    t=hi;
  }
  float r=root.w*taper(t);
  vec3 c=root.xyz+t*span.xyz+bend.xyz*arch(t);
  float curl=(span.w-.5)*smoothstep(.05,.2,-span.y)*.081;
  c.x+=curl*t*t*(1.-t)*sin(7.*t+span.w*5.);
  float reach=r*depth.z;
  float angle=acos(clamp((uCut-c.z)/max(reach,.000001),-1.,1.));
  float phi=(2.*position.x-1.)*(3.14159265-angle);
  if(angle==0. && position.x==1.) phi=-3.14159265;
  vec3 radial=-cos(phi)*depth+sin(phi)*across;
  vec3 p=c+r*radial;
  p.z=min(p.z,uCut);
  vec3 tangent=normalize(span.xyz+bend.xyz*(1.-2.*t));
  vNormal=normalize(radial-dot(radial,tangent)*tangent+(.051+.55*smoothstep(.9,1.,t))*tangent);
  vTone=vec4(t,span.w,position.z,bend.w);
  float s=t*3.;
  vShade=mix(mix(shade.x,shade.y,min(s,1.)),mix(shade.z,shade.w,max(s-2.,0.)),clamp(s-1.,0.,1.));
  vPoint=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const fragment = /* glsl */ `
in vec3 vNormal, vPoint;
in float vShade;
in vec4 vTone;
out vec4 frag;
void main(){
  float grain=fract(sin(dot(vPoint,vec3(127.1,311.7,74.7)))*43758.545);
  if(vTone.z>0.){
    float soft=.94+.033*vTone.x-.061*vShade+.039*(grain-.5)+vTone.w*.57;
    frag=vec4(vec3(1.,.973,.917)*soft,1.);
    return;
  }
  vec3 n=normalize(mat3(viewMatrix)*vNormal);
  vec3 p=vPoint-vec3(0.,.126,0.);
  vec3 mass=normalize(mat3(viewMatrix)*normalize((p+vec3(0.,.09,0.))*vec3(1.,1.34,1.)));
  vec3 key=normalize(vec3(-.82,1.,.59));
  float t=vTone.x;
  float wrap=.5+.5*dot(n,key);
  float diffuse=.5+.5*dot(mass,key);
  float edge=1.-abs(n.z);
  float ao=mix(.61,.979,smoothstep(.18,.89,t));
  float light=(.51+.51*diffuse+.38*(wrap-.45)+.044*edge*edge)*ao;
  // Thin tips transmit light, especially over a recessed neighbour.
  light+=.061*t*(1.-wrap);
  light*=1.034-.38*vShade;
  vec3 paper=mix(vec3(1.,.981,.934),vec3(1.,.926,.791),vTone.y*smoothstep(.62,1.,t));
  vec3 col=paper*(light+vTone.w+.069*(grain-.5));
  vec3 extra=max(col-.89,0.);
  frag=vec4(min(col,vec3(.89))+extra/(1.+extra*8.),1.);
}`;

// Bake soft occlusion once in model space. Splat the swept volume
// into a coarse grid and sample the local crowding along each spine.
function crowding(roots: number[], spans: number[], bends: number[]) {
  const n=48;
  const grid=new Float32Array(n*n*n), shade: number[]=[];
  function sample(i: number, t: number, weight: number) {
    const arch=t*(1-t);
    const pos=(k: number)=>n/2+34*(roots[i+k]!+t*spans[i+k]!+arch*bends[i+k]!);
    const x=pos(0), y=pos(1), z=pos(2);
    const start=Math.floor(x)+n*(Math.floor(y)+n*Math.floor(z));
    const u=x%1, v=y%1, w=z%1;
    let total=0;
    for(let k=0; k<8; k++) {
      const j=start+(k&1)+n*((k>>1&1)+n*(k>>2));
      const f=(k&1?u:1-u)*(k&2?v:1-v)*(k&4?w:1-w);
      if (weight) grid[j]=grid[j]!+weight*f;
      else total+=f*grid[j]!;
    }
    return total;
  }
  for(let i=0; i<roots.length; i+=4) {
    const length=Math.hypot(spans[i]!,spans[i+1]!,spans[i+2]!);
    const volume=length*roots[i+3]!**2*9000;
    for(let k=0; k<12; k++) {
      const t=(k+.5)/12;
      sample(i,t,volume*(1-t*t)**2);
    }
  }
  for(let i=0; i<roots.length; i+=4)
    for(let k=0; k<4; k++)
      shade.push(1-Math.exp(-.98*sample(i,k/3,0)));
  return shade;
}

export function makeMane({ radii: [rx,ry,rz], spine }: NonNullable<Model["mane"]>, cut: THREE.IUniform) {
  const geo = new THREE.InstancedBufferGeometry();
  const points: number[] = [], indices: number[] = [];
  // Both levels share the instance data. Coarser rings reduce vertex
  // work while dragging, even on a phone whose pixel budget is small.
  function tube(around: number, along: number) {
    const first=indices.length, base=points.length/3, stride=around+3;
    for (let j=0; j<=along; j++) {
      for (let i=0; i<=around; i++) points.push(i/around,j/along,0);
      points.push(1,j/along,1, 0,j/along,1);
      if (!j) continue;
      for (let i=0; i<stride-1; i++) {
        if (i===around) continue;
        const k=base+(j-1)*stride+i;
        indices.push(k,k+1,k+stride,k+1,k+stride+1,k+stride);
      }
    }
    return { first, size: indices.length-first };
  }
  const fine=tube(9,11), coarse=tube(5,5);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points,3));
  geo.setIndex(indices);

  const roots: number[] = [], spans: number[] = [], bends: number[] = [];
  let seed=117;
  const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const { smoothstep, lerp }=THREE.MathUtils;
  // Use a quadratic curve whose start tangent follows the surface
  // normal and whose end tangent hangs down. Integrate its speed so a
  // stronger bend does not shorten the measured path along a spine.
  const count=3560;
  const attachment=new THREE.Vector3(-.37,-.49,-.79).normalize();
  for (let i=0; i<count+1880; i++) {
    const bristle=i>=count;
    const h=bristle ? .43+.57*random() :
      THREE.MathUtils.clamp(1-2*(i+.5)/count+.047*(random()-.5),-.9999,.9999);
    const circle=Math.sqrt(1-h*h);
    const theta=i*2.39996322973+.066*(random()-.5);
    const dx=Math.cos(theta), dz=Math.sin(theta);
    const crease=.069*Math.exp(-51*(h+.12+.048*Math.sin(5*theta))**2);
    const x=rx*circle*dx*(1-crease), z=rz*circle*dz*(1-crease);
    const fold=x+.27*z+.092;
    const y=.126+ry*h-.016*Math.exp(-120*fold*fold)*smoothstep(ry*h,-.07,.22)
      -.029*x+.012*Math.sin(11*z+3*x)+.009*Math.sin(24*x+9*z)*Math.cos(17*z-4*x);
    if (attachment.dot(new THREE.Vector3(circle*dx,h,circle*dz))>.829+.042*random()) continue;

    const wave=Math.sin(29*x+16*z+11*y)+Math.sin(34*z-24*y);
    const belt=h+.055*wave+.146*(random()-.5);
    const upper=bristle ? 1 : smoothstep(belt,.122,.923);
    const radius=(.012+.0075*random())*(bristle ? .52 : 1-.38*upper);
    const inset=.027;
    const length=lerp(spine,.035+.032*random(),upper);
    const rootDirection=new THREE.Vector3(circle*dx/rx,h/ry,circle*dz/rz).normalize();
    const bank=theta+.084*wave+.186*(random()-.5);
    const normal=new THREE.Vector3(circle*Math.cos(bank)/rx,(h+.044*wave+.12*(random()-.5))/ry,circle*Math.sin(bank)/rz).normalize();
    const angle=theta+.187*wave+.507*(random()-.5);
    const furrow=Math.exp(-48*(h+.119+.084*Math.sin(5*theta+.7)+.026*wave)**2);
    const turn=bristle ? .68 : smoothstep(belt,.51,.985);
    const lean=lerp(.031+.18*random()+.055*wave-.213*furrow,.785,turn);
    const tip=new THREE.Vector3(lean*Math.cos(angle),lerp(-1,.36,turn),lean*Math.sin(angle)).normalize();
    // Keep the bend monotone in z so a cut cannot isolate a tip.
    if(tip.z*normal.z<0) { tip.z=0; tip.normalize(); }
    const dot=normal.dot(tip);
    let speed=0;
    for(let j=0; j<12; j++){
      const t=(j+.5)/12;
      speed+=Math.sqrt(1-2*t*(1-t)*(1-dot))/12;
    }
    const scale=(length+inset)/(2*speed)-.5*inset;
    roots.push(x-inset*rootDirection.x,y-inset*rootDirection.y,z-inset*rootDirection.z,radius);
    const start=normal.multiplyScalar(scale+inset);
    const end=tip.multiplyScalar(scale);
    spans.push(start.x+end.x,start.y+end.y,start.z+end.z,random());
    // The back of a ring includes its changing radius. Limit its
    // curvature as well as the centreline so only one interval survives.
    const bendZ=Math.abs(start.z)>=Math.abs(end.z) ? start.z-end.z : 0;
    bends.push(start.x-end.x,start.y-end.y,bendZ,.104*(random()-.5)-.073*furrow);
  }
  for (const [name, data] of [["root",roots],["span",spans],["bend",bends]] as const)
    geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(data),4));
  geo.setAttribute("shade",new THREE.InstancedBufferAttribute(new Float32Array(crowding(roots,spans,bends)),4));
  geo.instanceCount=roots.length/4;
  const material=new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide, uniforms: { uCut: cut }, blending: THREE.NoBlending,
  });
  const mesh=new THREE.Mesh(geo,material);
  mesh.frustumCulled=false;
  mesh.renderOrder=1;
  return {
    mesh,
    detail(sharp: boolean) {
      const level=sharp ? fine : coarse;
      geo.setDrawRange(level.first,level.size);
    },
    dispose() { material.dispose(); geo.dispose(); },
  };
}
