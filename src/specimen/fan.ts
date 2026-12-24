// The ray-marched cap and individual hairs use the same uneven surface.
// Returns height above the model origin and signed distance to the rim.
export const FAN_SURFACE = /* glsl */ `
uniform vec4 uD;
vec2 fanSurface(vec2 p){
  float x=p.x, z=p.y+.4;
  vec2 q=vec2(x*(.712+.42*(1.-smoothstep(.01,.39,z))),z-.404);
  float a=atan(q.x,q.y);
  float lobes=.023*sin(7.*a+.4)+.02*sin(11.*a+1.8)+.011*cos(17.*a);
  float small=.006*sin(31.*a-1.)+.004*sin(49.*a)+.002*cos(75.*a);
  float edge=length(q)-.408-(lobes+small)*smoothstep(.01,.35,z);
  float r=sqrt(x*x+z*z+.0024);
  float arch=-.146+.297*(1.-exp(-3.8*r))-.125*r-.168*x*x;
  float folds=.024*sin(14.*x-3.*z)+.012*sin(26.*x+8.*z)+.007*cos(37.*x-16.*z);
  float height=arch+folds*smoothstep(.04,.52,r)-.026*smoothstep(-.057,.009,edge);
  return vec2(height,edge);
}
`;


