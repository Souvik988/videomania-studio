"""Atlas FX: a GPU operator language for the editing atlas.

Every operator is a small GLSL function `vec3 fx(vec2 uv)` with named numeric parameters. Operators chain into
stacks, so one stack can rebuild a host effect (a Boris FX glow, an After Effects ripple) or something new. The same
runtime renders the catalogue operators, the inventor's stacks and shaders the agent writes itself (`forge`).

Contract inside a shader (uv is y-down: 0,0 is the top-left of the picture):
  T(p) current picture   TP(p) previous source frame   TF(p) previous output (feedback)
  k  strength from the cue envelope x amount (0..1, may exceed 1)    u  progress through the cue 0..1
  t  seconds since the cue began    frame  frame index in the cue    seed  per-cue random seed
  res  pixel size    aspect  width/height    helpers: hash noise fbm luma rot mir hsv2rgb rgb2hsv sat
Parameters are written P_NAME and compiled in as constants, so each variant is its own fast program.

fx_pass registers every operator as the preset `ax_<id>` (and every saved invention as `inv_<id>`), so cue files,
the director and the editor can use them like the built-in effects.
"""
import argparse
import hashlib
import json
import math
import re
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent

HEAD = """#version 330
uniform sampler2D src, prev, fb;
uniform vec2 res;
uniform float k, u, t, frame, seed, aspect;
in vec2 uv0;
out vec4 outColor;
#define PI 3.14159265
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32+seed*0.013);return fract(p.x*p.y);}
float hash1(float n){return fract(sin(n*12.9898+seed*0.37)*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec2 mir(vec2 p){return 1.-abs(1.-mod(p,2.));}
vec3 T(vec2 p){return texture(src,mir(p)).rgb;}
vec3 TP(vec2 p){return texture(prev,mir(p)).rgb;}
vec3 TF(vec2 p){return texture(fb,mir(p)).rgb;}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 sat(vec3 c,float s){return mix(vec3(luma(c)),c,s);}
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));
 vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);float e=1e-10;
 return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}
vec3 hsv2rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
vec2 px(){return 1./res;}
vec3 gauss(vec2 p,float r){vec3 s=vec3(0);for(int i=0;i<24;i++){float a=float(i)*2.39996;float d=sqrt((float(i)+.5)/24.);
 s+=T(p+vec2(cos(a)/aspect,sin(a))*d*r);}return s/24.;}
vec3 sobel(vec2 p){vec2 e=px();float tl=luma(T(p+e*vec2(-1,-1))),tc=luma(T(p+e*vec2(0,-1))),tr=luma(T(p+e*vec2(1,-1)));
 float ml=luma(T(p+e*vec2(-1,0))),mr=luma(T(p+e*vec2(1,0)));
 float bl=luma(T(p+e*vec2(-1,1))),bc=luma(T(p+e*vec2(0,1))),br=luma(T(p+e*vec2(1,1)));
 float gx=-tl-2.*ml-bl+tr+2.*mr+br,gy=-tl-2.*tc-tr+bl+2.*bc+br;return vec3(length(vec2(gx,gy)),gx,gy);}
vec3 screen(vec3 a,vec3 b){return 1.-(1.-a)*(1.-b);}
vec3 overlay(vec3 a,vec3 b){return mix(2.*a*b,1.-2.*(1.-a)*(1.-b),step(.5,a));}
"""
VERTEX = """#version 330
out vec2 uv0;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv0=p;gl_Position=vec4(p*2.-1.,0.,1.);}"""

OPS = {}


def op(id, family, slot, body, params=None, env="hit", dur=0.5, centre="start", blend=False, job="", avoid="",
       sfx=(), keys="", feedback=False):
    """Register an operator. family = fx_pass family; slot = the director's use (hook accent cut texture grade camera
    time overlay frame). keys = words that tie atlas entries to this operator."""
    OPS[id] = dict(id=id, family=family, slot=slot, body=body.strip(), params=params or {}, env=env, dur=dur,
                   centre=centre, blend=blend, job=job, avoid=avoid, sfx=list(sfx), keys=keys, feedback=feedback)


# ---------------------------------------------------------------------------------------------- blur & focus
op("gauss_blur", "camera", "accent", "return gauss(uv,P_RADIUS*k/res.y);", {"RADIUS": 22},
   "swell", .5, job="Defocus the whole frame: a breath, a pause, a dream, an unreadable truth.",
   keys="gaussian blur fast box blur smart blur compound blur blur soften defocus", sfx=[("whoosh-slow-hard", "peak", -10)])
op("directional_blur", "camera", "accent", """
vec2 d=vec2(cos(P_ANGLE),sin(P_ANGLE))*P_LENGTH*k/res.y;d.x/=aspect;vec3 s=vec3(0);
for(int i=0;i<32;i++){s+=T(uv+d*(float(i)/31.-.5));}return s/32.;""", {"ANGLE": 0.0, "LENGTH": 90},
   "swell", .35, job="Motion streak along one direction: speed, travel, a whip.",
   keys="directional blur motion blur vector blur smear blur blurdirectional blurmotion", sfx=[("whoosh-fast-hard", "peak", -4)])
op("zoom_blur", "camera", "accent", """
vec2 c=vec2(P_CX,P_CY);vec3 s=vec3(0);for(int i=0;i<32;i++){float f=1.-P_AMOUNT*k*float(i)/31.;s+=T(c+(uv-c)*f);}return s/32.;""",
   {"CX": .5, "CY": .5, "AMOUNT": .22}, "hit", .4, job="Radial speed blur out of the centre: instantly, arrival, impact.",
   keys="radial blur zoom blur radial fast blur z-blur light zoom crash zoom", sfx=[("whoosh-fast-hard", "start", -3)])
op("spin_blur", "camera", "accent", """
vec2 c=vec2(P_CX,P_CY);vec3 s=vec3(0);vec2 d=(uv-c)*vec2(aspect,1.);
for(int i=0;i<32;i++){float a=P_ANGLE*k*(float(i)/31.-.5);vec2 q=rot(a)*d;s+=T(c+q/vec2(aspect,1.));}return s/32.;""",
   {"CX": .5, "CY": .5, "ANGLE": .5}, "swell", .4, job="Rotational blur: dizziness, a spin, the world turning.",
   keys="spin blur spiral blur rotational blur cc radial blur spin", sfx=[("whoosh-medium-hard", "peak", -6)])
op("lens_bokeh", "camera", "accent", """
vec3 s=vec3(0);float w=0.;float r=P_RADIUS*k/res.y;for(int i=0;i<40;i++){float a=float(i)*2.39996;float d=sqrt((float(i)+.5)/40.);
vec3 c=T(uv+vec2(cos(a)/aspect,sin(a))*d*r);float g=1.+pow(luma(c),4.)*P_BOKEH;s+=c*g;w+=g;}return s/w;""",
   {"RADIUS": 30, "BOKEH": 9}, "swell", .6, job="Camera lens defocus with bright bokeh discs: cinematic softness, a night city.",
   keys="lens blur camera lens blur bokeh blur fast lens blur defocus advanced defocus zdefocus lens shape circle blur prism defocusprism", sfx=[("shimmer-short-soft", "peak", -10)])
op("tilt_shift", "camera", "grade", """
float m=smoothstep(P_BAND,P_BAND+.25,abs(uv.y-P_CENTER));vec3 c=gauss(uv,P_RADIUS*m*k/res.y);return sat(c,1.+.35*k);""",
   {"CENTER": .55, "BAND": .08, "RADIUS": 26}, "hold", 1.5, job="Miniature world: sharp band, soft top and bottom.",
   keys="tilt shift gradient blur variable blur split field miniature", sfx=[])
op("rack_focus", "camera", "accent", """
float m=smoothstep(.35,.65,uv.y);float a=mix(m,1.-m,u);return gauss(uv,P_RADIUS*a*k/res.y);""", {"RADIUS": 24},
   "hold", 1.2, job="Focus travels from one plane to the other: shift attention from background to subject.",
   keys="rack focus rack defocus focus pull depth of field racked dfcomp", sfx=[])
op("defocus_breath", "camera", "accent", """
vec2 c=vec2(.5);vec2 q=c+(uv-c)/(1.+.04*k);return gauss(q,P_RADIUS*k/res.y);""", {"RADIUS": 14}, "swell", .7,
   job="The lens breathes out of focus and back: a thought, a memory beginning.", keys="soft focus focus breathing defocus pulse lens blur dissolve", sfx=[])
op("sharpen", "texture", "grade", "vec3 c=T(uv);vec3 b=gauss(uv,2.5/res.y);return clamp(c+(c-b)*P_AMOUNT*k,0.,1.);",
   {"AMOUNT": 1.4}, "hold", 2.0, job="Crisp detail: a product, a texture, a 4K claim.",
   keys="sharpen unsharp mask magic sharp detail sharp highpass smart sharpen", sfx=[])
op("channel_blur", "distort", "accent", """
float r=P_RADIUS*k/res.y;return vec3(gauss(uv,r).r,gauss(uv,r*.4).g,T(uv).b);""", {"RADIUS": 20}, "hit", .4,
   job="Colour channels blur apart: a dreamy chromatic smear.", keys="channel blur blur channels blurchroma chroma blur rgb blur", sfx=[])
op("beauty_smooth", "texture", "grade", """
vec3 c=T(uv);vec3 s=vec3(0);float w=0.;for(int i=0;i<16;i++){float a=float(i)*2.39996;float d=sqrt((float(i)+.5)/16.);
vec3 q=T(uv+vec2(cos(a)/aspect,sin(a))*d*P_RADIUS/res.y);float g=exp(-dot(q-c,q-c)*60.);s+=q*g;w+=g;}return mix(c,s/w,k);""",
   {"RADIUS": 6}, "hold", 2.0, blend=False, job="Edge-aware skin smoothing: beauty, a portrait, a soft glamour beat.",
   keys="beauty bilateral blur edge aware blur edgeawareblur skin tone beauty studio smooth tone median", sfx=[])

# ---------------------------------------------------------------------------------------------- light & glow
op("glow", "light", "accent", """
vec3 c=T(uv);vec3 b=vec3(0);float r=P_RADIUS/res.y;for(int i=0;i<24;i++){float a=float(i)*2.39996;float d=sqrt((float(i)+.5)/24.);
vec3 q=T(uv+vec2(cos(a)/aspect,sin(a))*d*r);b+=max(q-P_THRESH,0.);}return c+b/24.*P_GAIN*k;""",
   {"RADIUS": 40, "THRESH": .55, "GAIN": 3.0}, "hit", .5, job="Highlights glow: magic, perfect, a win, a neon sign.",
   keys="glow film glow fast film glow wonder glow ultraglow glow edges glow aura colorize glow rough glow glow alpha bloom dazzle", sfx=[("shimmer-short-soft", "start", -8)])
op("bloom_soft", "light", "grade", """
vec3 c=T(uv);vec3 b=gauss(uv,P_RADIUS/res.y);return screen(c,max(b-.3,0.)*P_GAIN*k);""", {"RADIUS": 60, "GAIN": 1.1},
   "hold", 2.0, job="Diffused dreamy bloom over the whole picture: warm memories, romance.",
   keys="bloom diffusion mist halo atmospheric glow silk soft glow pro mist net diffuse gloom", sfx=[])
op("glow_darks", "light", "grade", """
vec3 c=T(uv);vec3 b=gauss(uv,P_RADIUS/res.y);return c*(1.-k*.5)+min(b,vec3(.35))*k*.4-vec3(.05*k);""", {"RADIUS": 40},
   "hold", 1.5, job="Shadows bleed and glow darkly: dread, horror, a noir beat.", keys="glow darks glowdarks gloom darken shadow glow", sfx=[])
op("god_rays", "light", "accent", """
vec2 c=vec2(P_CX,P_CY);vec2 d=(uv-c)/64.*P_LENGTH;vec2 p=uv;vec3 s=vec3(0);float w=1.;
for(int i=0;i<64;i++){p-=d;vec3 q=T(p);s+=max(q-P_THRESH,0.)*w;w*=.965;}return T(uv)+s/64.*P_GAIN*k;""",
   {"CX": .5, "CY": .3, "LENGTH": .9, "THRESH": .5, "GAIN": 6.0}, "swell", 1.0,
   job="Volumetric light rays from a bright source: divine, hope, a revelation.",
   keys="light rays volumetric rays rays radiant cc light rays edge rays holy light rays puffy rays streaky rays textured rays ripply rays ring rays wedge", sfx=[("shimmer-short-soft", "peak", -6)])
op("lens_flare", "light", "accent", """
vec2 l=vec2(P_LX+.1*sin(u*2.),P_LY);vec3 c=T(uv);vec2 a=(uv-l)*vec2(aspect,1.);float d=length(a);
vec3 f=vec3(1.,.8,.55)*pow(max(0.,1.-d*2.2),6.)*2.;f+=vec3(.6,.75,1.)*smoothstep(.02,0.,abs(a.y))*pow(max(0.,1.-abs(a.x)*.7),3.);
for(int i=1;i<6;i++){vec2 g=mix(l,vec2(1.)-l,float(i)*.22);float r=length((uv-g)*vec2(aspect,1.));
f+=hsv2rgb(vec3(.08*float(i)+.5,.6,1.))*smoothstep(.06+.02*float(i),.0,r)*.25;}
f+=vec3(.4,.6,1.)*smoothstep(.012,0.,abs(d-.33))*.5;return screen(c,f*k);""", {"LX": .25, "LY": .25}, "swell", 1.0,
   job="An optical lens flare with ghosts: premium, cinematic, sun, a product hero.",
   keys="lens flare lens flare 3d lens flare advanced lensflare flare sun lens flash optical flare", sfx=[("shimmer-short-soft", "peak", -6)])
op("light_sweep", "light", "accent", """
vec3 c=T(uv);float x=(uv.x*cos(P_ANGLE)+uv.y*sin(P_ANGLE));float b=smoothstep(P_WIDTH,0.,abs(x-mix(-.3,1.5,u)));
return c+vec3(1.,.97,.9)*b*P_GAIN*k*(.4+luma(c));""", {"ANGLE": .6, "WIDTH": .09, "GAIN": 1.2}, "hold", .8,
   job="A shine band glides across: a logo, chrome, 'premium', a reveal.",
   keys="light sweep cc light sweep shine glint sweep light wipe chrome", sfx=[("shimmer-short-soft", "start", -6)])
op("anamorphic_streak", "light", "accent", """
vec3 c=T(uv);vec3 s=vec3(0);for(int i=0;i<48;i++){float o=(float(i)/47.-.5)*P_LENGTH/aspect;vec3 q=T(uv+vec2(o,0));
s+=max(q-P_THRESH,0.)*(1.-abs(float(i)/47.-.5)*2.);}return c+s/24.*vec3(.45,.7,1.)*P_GAIN*k;""",
   {"LENGTH": .7, "THRESH": .6, "GAIN": 2.5}, "swell", .8, job="Horizontal blue streaks from the brights: sci-fi, night, anamorphic cinema.",
   keys="streaks anamorphic streak stretch glint horizontal flare", sfx=[("shimmer-short-soft", "peak", -8)])
op("star_glint", "light", "accent", """
vec3 c=T(uv);vec3 s=vec3(0);for(int j=0;j<4;j++){vec2 d=rot(float(j)*PI/4.+P_ANGLE)*vec2(1.,0.);
for(int i=1;i<20;i++){float o=float(i)/19.*P_LENGTH;s+=(max(T(uv+d*o*vec2(1./aspect,1.))-P_THRESH,0.)+max(T(uv-d*o*vec2(1./aspect,1.))-P_THRESH,0.))*(1.-float(i)/20.);}}
return c+s/40.*P_GAIN*k;""", {"ANGLE": .3, "LENGTH": .12, "THRESH": .7, "GAIN": 4.0}, "hit", .6,
   job="Star-shaped glints on sparkling highlights: jewellery, magic, a twinkle.",
   keys="glint star glint multi-star starglow twinkle glintrainbow sparkle star filter", sfx=[("sting-bright-short", "start", -8)])
op("exposure_flash", "light", "accent", "vec3 c=T(uv);return c*(1.+P_STOPS*k)+vec3(k*P_LIFT);",
   {"STOPS": 2.2, "LIFT": .25}, "hit", .25, job="Overexposure flash: a camera snap, an impact, a new world.",
   keys="exposure flash overexpose overexposed flashing fade flash to white flashbulbs strobe exposure fade overexposed", sfx=[("cinematic-drum-big", "start", -3)])
op("light_leak_gl", "light", "texture", """
vec3 c=T(uv);float n=fbm(vec2(uv.x*1.6+t*P_SPEED,uv.y*1.1-t*P_SPEED*.6));float m=smoothstep(.45,.85,n)*smoothstep(1.2,.2,uv.x+uv.y*.3);
vec3 col=mix(vec3(1.,.35,.08),vec3(1.,.8,.3),n);return screen(c,col*m*1.4*k);""", {"SPEED": .25}, "swell", 1.4,
   job="Organic warm light leaking through the film: nostalgia, a summer, the ending.",
   keys="light leaks light leak chroma leaks lightleak film leak burn chroma mood lighting", sfx=[("whoosh-slow-hard", "peak", -9)])
op("halation", "light", "grade", """
vec3 c=T(uv);vec3 b=gauss(uv,P_RADIUS/res.y);float h=max(luma(b)-.55,0.);return c+vec3(1.,.25,.1)*h*P_GAIN*k;""",
   {"RADIUS": 28, "GAIN": 1.6}, "hold", 2.0, job="Red film halation around highlights: real 35 mm film.",
   keys="halation film halo red glow orthicon", sfx=[])
op("neon_edges", "light", "accent", """
vec3 e=sobel(uv);float g=smoothstep(.1,.6,e.x);vec3 col=hsv2rgb(vec3(fract(P_HUE+uv.x*.3+t*.2),.85,1.));
vec3 bg=T(uv)*(1.-.8*k);return bg+col*g*1.6*k;""", {"HUE": .55}, "hold", .8,
   job="Edges turn into neon lines over a dark frame: cyber, night club, energy.",
   keys="neon glow edges edge glow edge lighting radiant edges neon filter glow edges edgecolorize rgb edges", sfx=[("digital-power-up", "start", -6)])
op("spotlight", "light", "grade", """
vec2 c=vec2(P_CX+.08*sin(t*.7),P_CY);float d=length((uv-c)*vec2(aspect,1.));float m=smoothstep(P_SIZE,P_SIZE*.35,d);
vec3 col=T(uv);return col*mix(1.-.85*k,1.+.25*k,m);""", {"CX": .5, "CY": .45, "SIZE": .45}, "hold", 1.5,
   job="Stage spotlight on the subject, the rest falls dark: attention, a confession.",
   keys="spotlight spot light stage light alpha spotlight reverse spotlight key light", sfx=[])
op("bokeh_lights", "light", "overlay", """
vec3 c=T(uv);vec3 s=vec3(0);for(int i=0;i<18;i++){vec2 p=vec2(hash1(float(i)),hash1(float(i)+7.));p.y=fract(p.y-t*.03*(1.+hash1(float(i)+3.)));
float r=.03+.06*hash1(float(i)+11.);float d=length((uv-p)*vec2(aspect,1.));
s+=hsv2rgb(vec3(.08+.12*hash1(float(i)+5.),.5,1.))*smoothstep(r,r*.8,d)*.35;}return screen(c,s*k);""", {}, "hold", 2.0,
   job="Out-of-focus fairy lights float in front: warmth, celebration, a festive night.",
   keys="bokeh lights bokehlights orbs fairy lights circles floating lights", sfx=[])
op("sparkles", "light", "overlay", """
vec3 c=T(uv);vec2 g=floor(uv*res/12.);float h=hash(g+floor(t*8.));float b=luma(T((g+.5)*12./res));
vec2 f=fract(uv*res/12.)-.5;float star=max(0.,1.-length(f)*6.)+max(0.,1.-abs(f.x)*20.)*max(0.,1.-abs(f.y)*3.)+max(0.,1.-abs(f.y)*20.)*max(0.,1.-abs(f.x)*3.);
return c+vec3(1.)*star*step(1.-P_DENSITY,h)*smoothstep(.55,.9,b)*k*1.5;""", {"DENSITY": .08}, "hold", 1.2,
   job="Twinkling sparkles on the bright parts: glamour, magic dust, clean, new.",
   keys="sparkles sparklescolor glitter twinklestar twinkle sparkle magic dust", sfx=[("sting-bright-short", "start", -8)])
op("light_flicker", "light", "texture", "vec3 c=T(uv);float f=noise(vec2(t*P_RATE,seed));return c*(1.-P_DEPTH*k*f);",
   {"RATE": 18, "DEPTH": .55}, "hold", 1.0, job="Unstable flickering light: a failing bulb, horror, an old projector.",
   keys="light flicker flicker flicker loop flickerremove fluctuate fluorescent light", sfx=[])
op("lightning_bolt", "light", "overlay", """
vec3 c=T(uv);float x=P_X+(fbm(vec2(uv.y*6.,floor(t*12.)))-.5)*.25;float d=abs(uv.x-x);
float core=smoothstep(.004,0.,d),halo=smoothstep(.06,0.,d);return c+vec3(.7,.8,1.)*(core*2.+halo*.6)*k;""", {"X": .5}, "hit", .35,
   job="An electric bolt strikes the frame: power, shock, a zap.",
   keys="lightning advanced lightning zap ultrazap zapfrom zapto electric laser beam lightning bend", sfx=[("digital-glitch-clear", "start", -2)])

# ---------------------------------------------------------------------------------------------- distortion
op("wave_warp", "distort", "accent", """
vec2 p=uv+vec2(sin(uv.y*P_FREQ+t*6.),cos(uv.x*P_FREQ*.7+t*5.))*P_AMP*k;return T(p);""", {"FREQ": 18, "AMP": .012}, "swell", .7,
   job="Heat-haze wobble: a dream, confusion, under water.",
   keys="wave warp wave filter warpwaves wave world wavy screen underwater liquid distortion sea-sick", sfx=[("whoosh-slow-hard", "peak", -8)])
op("ripple", "distort", "accent", """
vec2 c=vec2(P_CX,P_CY);vec2 d=(uv-c)*vec2(aspect,1.);float r=length(d);float w=sin(r*P_FREQ-t*14.)*exp(-r*3.)*P_AMP*k;
return T(uv+normalize(d+1e-5)/vec2(aspect,1.)*w);""", {"CX": .5, "CY": .5, "FREQ": 60, "AMP": .025}, "hit", .8,
   job="Concentric ripples like a drop on water: an idea lands, a shock spreads.",
   keys="ripple cc ripple pulse droplet warpdrops warp puddle water waves ripple filter rings", sfx=[("boom-hit-soft", "start", -6)])
op("twirl", "distort", "accent", """
vec2 c=vec2(P_CX,P_CY);vec2 d=(uv-c)*vec2(aspect,1.);float r=length(d);float a=P_ANGLE*k*smoothstep(P_RADIUS,0.,r);
return T(c+(rot(a)*d)/vec2(aspect,1.));""", {"CX": .5, "CY": .5, "ANGLE": 3.0, "RADIUS": .6}, "swell", .6,
   job="The picture twists like a whirlpool: confusion, a portal, hypnosis.",
   keys="twirl vortex warpvortex swirl whirl twister cc twister black hole dust devil", sfx=[("whoosh-medium-hard", "peak", -5)])
op("bulge", "distort", "accent", """
vec2 c=vec2(P_CX,P_CY);vec2 d=(uv-c)*vec2(aspect,1.);float r=length(d);float f=1.-P_AMOUNT*k*smoothstep(P_RADIUS,0.,r);
return T(c+d*f/vec2(aspect,1.));""", {"CX": .5, "CY": .5, "AMOUNT": .45, "RADIUS": .55}, "hit", .4,
   job="A fisheye bubble pushes toward the viewer (negative amount pinches): YOU, direct address.",
   keys="bulge magnify warp bubble warpbubble warp puff poke spherize sphere fisheye warpmagnify pinch fun house", sfx=[("move-zoom-in", "peak", -3)])
op("turbulence", "distort", "accent", """
vec2 n=vec2(fbm(uv*P_SCALE+t*.6),fbm(uv*P_SCALE+vec2(5.2,1.3)-t*.5))-.5;return T(uv+n*P_AMP*k);""",
   {"SCALE": 4.0, "AMP": .06}, "swell", .8, job="Turbulent liquid displacement: chaos, smoke, melting reality.",
   keys="turbulent displace turbulence liquify flo motion distort displacement map warp mesh warp bezier warp blobbylize knead", sfx=[("whoosh-slow-hard", "peak", -6)])
op("heat_haze", "distort", "texture", "vec2 n=vec2(noise(uv*vec2(30.,8.)+vec2(0.,-t*3.))-.5,0.);return T(uv+n*P_AMP*k);",
   {"AMP": .008}, "hold", 2.0, job="Rising heat shimmer: a desert, an engine, tension building.",
   keys="heat haze heat distortion shimmer mirage", sfx=[])
op("kaleidoscope", "distort", "accent", """
vec2 d=(uv-.5)*vec2(aspect,1.);float a=atan(d.y,d.x)+t*P_SPIN;float r=length(d);float s=2.*PI/P_SEGMENTS;a=abs(mod(a,s)-s*.5);
vec2 q=vec2(cos(a),sin(a))*r;vec3 kc=T(.5+q/vec2(aspect,1.));return mix(T(uv),kc,clamp(k,0.,1.));""",
   {"SEGMENTS": 8, "SPIN": .3}, "hold", 1.0, job="Kaleidoscope mirror segments: psychedelia, infinite options, a trip.",
   keys="kaleidoscope kaleida kaleido kaleidotile kaleidoradial kaleidopolar mandala kaleidoscopic diamonds", sfx=[("shimmer-short-soft", "start", -6)])
op("polar_warp", "distort", "accent", """
vec2 d=(uv-.5)*vec2(aspect,1.);float a=atan(d.y,d.x)/(2.*PI)+.5;float r=length(d)*1.4;vec3 pc=T(vec2(a,r));
return mix(T(uv),pc,clamp(k,0.,1.));""", {}, "hold", .8, job="Rectangular world wrapped into polar coordinates: a tiny planet, a tunnel.",
   keys="polar coordinates polar warp polar displacement warppolar tiny planet polar filter", sfx=[("whoosh-medium-hard", "start", -6)])
op("mirror_fold", "distort", "frame", """
vec2 p=uv;if(P_AXIS<.5){p.x=uv.x<.5?uv.x:1.-uv.x;}else{p.y=uv.y<.5?uv.y:1.-uv.y;}return mix(T(uv),T(p),clamp(k,0.,1.));""",
   {"AXIS": 0}, "hold", 1.0, job="Mirror the frame down the middle: symmetry, duality, a split personality.",
   keys="mirror mirror filter symmetry flop flip mirror tile reflection", sfx=[])
op("glass_refract", "distort", "accent", """
float e=.003;float h=fbm(uv*P_SCALE+t*.1);vec2 g=vec2(fbm(uv*P_SCALE+vec2(e,0.)+t*.1)-h,fbm(uv*P_SCALE+vec2(0.,e)+t*.1)-h)/e;
vec3 c=T(uv+g*P_AMP*k);float spec=pow(max(0.,dot(normalize(vec3(-g*.6,1.)),normalize(vec3(.4,-.5,1.)))),40.);return c+spec*.6*k;""",
   {"SCALE": 3.0, "AMP": .004}, "hold", 1.0, job="Seen through rippled glass with specular highlights: frosted window, a distorted view.",
   keys="glass cc glass glass distortion glass block refraction embossglass frost frosted glass distort", sfx=[])
op("barrel", "distort", "camera", """
vec2 d=uv-.5;float r2=dot(d*vec2(aspect,1.),d*vec2(aspect,1.));return T(.5+d*(1.+P_AMOUNT*k*r2)/(1.+P_AMOUNT*k*.25));""",
   {"AMOUNT": .6}, "hit", .5, job="Wide-angle barrel distortion: GoPro, extreme sports, a fish-eye punch.",
   keys="lens distortion wide angle lens barrel optics compensation warpfisheye fisheye lens correction freelens", sfx=[])
op("vortex_spin", "distort", "accent", """
vec2 c=vec2(.5);vec2 d=(uv-c)*vec2(aspect,1.);float r=length(d);float a=P_TURNS*k*(1.-smoothstep(0.,.8,r))*(1.+sin(t*3.)*.2);
vec2 q=rot(a)*d*(1.+.3*k*(1.-r));return T(c+q/vec2(aspect,1.));""", {"TURNS": 6.0}, "swell", .8,
   job="Spinning vortex sucking the frame in: a black hole, losing control.", keys="vortex black hole whirlpool spiral swirl", sfx=[("whoosh-medium-hard", "peak", -4)])
op("droste_zoom", "distort", "accent", """
vec2 d=(uv-.5)*vec2(aspect,1.);float r=length(d)+1e-4;float a=atan(d.y,d.x);float lr=log(r)-t*P_SPEED;lr=mod(lr,log(P_RATIO))-log(P_RATIO);
vec2 q=exp(lr)*vec2(cos(a),sin(a))*1.8;vec3 dc=T(.5+q/vec2(aspect,1.));return mix(T(uv),dc,clamp(k,0.,1.));""",
   {"SPEED": .8, "RATIO": 3.0}, "hold", 1.2, job="Infinite recursive zoom (the picture inside itself): a loop, an obsession.",
   keys="infinite zoom infinitezoom droste recursive mobius zoom feedback", sfx=[("whoosh-slow-hard", "start", -6)])
op("shear", "distort", "accent", "return T(uv+vec2((uv.y-.5)*P_AMOUNT*k,0.));", {"AMOUNT": .35}, "hit", .35,
   job="The frame leans sideways: slant, off-balance, a stumble.", keys="slant shear skew lean cc slant", sfx=[])
op("luma_displace", "distort", "accent", """
float l=luma(T(uv));return T(uv+vec2(l-.5,l-.5)*P_AMP*k);""", {"AMP": .05}, "hold", .6,
   job="The picture displaces by its own brightness: embossed liquid, a hallucination.",
   keys="displacement filter displacement map vector displacement embossdistort distortblur bump map", sfx=[])
op("rgb_drift", "glitch", "accent", """
vec2 o=vec2(noise(vec2(t*7.,1.))-.5,noise(vec2(t*7.,9.))-.5)*P_AMP*k;return vec3(T(uv+o).r,T(uv).g,T(uv-o).b);""",
   {"AMP": .03}, "hit", .4, job="Colour channels drift apart and wander: a misregistered print, a nervous beat.",
   keys="distortrgb warpchroma distortchroma misalignment chromatic aberration rgb split shift channels rgb displacement vr chromatic", sfx=[("digital-glitch-subtle", "start", -3)])
op("earthquake", "camera", "camera", """
vec2 o=vec2(noise(vec2(t*40.,2.))-.5,noise(vec2(t*40.,7.))-.5)*P_AMP*k;return T(uv+o);""", {"AMP": .05}, "hit", .6,
   job="Violent high-frequency shake: an explosion, an earthquake, a heavy landing.",
   keys="earthquake camera shake shake s_shake impact shake rattle jitter", sfx=[("cinematic-slam-big", "start", 0)])
op("slit_stretch", "distort", "accent", """
float l=mix(1.2,P_LINE,k);vec2 p=uv;if(uv.y>l)p.y=l;return T(p);""", {"LINE": .55}, "hold", .6,
   job="Pixels stretch from a line into streaks: a time freeze, an energy drain.",
   keys="stretch frame edges stretchframeedges slit scan slit tunnel edge extension pixel stretch", sfx=[])
op("strip_slide", "glitch", "accent", """
float n=floor(uv.y*P_STRIPS);float dir=mod(n,2.)<1.?1.:-1.;return T(uv+vec2(dir*k*P_AMP*(.4+hash1(n)),0.));""",
   {"STRIPS": 14, "AMP": .3}, "hit", .4, job="Horizontal strips slide in opposite directions: a shredder, a reveal, a glitchy cut.",
   keys="strip slide stripslide parallax strips parallaxstrips slice sliced scale venetian louver", sfx=[("whoosh-fast-hard", "start", -4)])
op("tile_scramble", "glitch", "accent", """
vec2 g=vec2(P_N,P_N*.6);vec2 c=floor(uv*g);vec2 f=fract(uv*g);float h=hash(c+floor(t*10.));vec2 c2=floor(vec2(hash(c+3.),hash(c+9.))*g);
vec2 q=(mix(c,c2,step(1.-P_CHANCE*k,h))+f)/g;return T(q);""", {"N": 8, "CHANCE": .5}, "hit", .4,
   job="Tiles shuffle like a broken puzzle: chaos, scrambled memory.",
   keys="tile scramble tilescramble random tile cracked tiles shuffle mosaic dissolve block motion", sfx=[("digital-scramble", "start", -2)])
op("sphere_wrap", "distort", "accent", """
vec2 d=(uv-.5)*vec2(aspect,1.);float r=length(d);float m=smoothstep(.42,.4,r);float z=sqrt(max(0.,.4*.4-r*r));vec2 q=d/(z+.25)*.3+vec2(t*.05,0.);
vec3 s=T(.5+q/vec2(aspect,1.))*(.5+.5*z/.4)+pow(max(0.,1.-length(d-vec2(-.12,-.12))*5.),3.)*.4;return mix(T(uv),mix(T(uv)*.2,s,m),clamp(k,0.,1.));""",
   {}, "hold", 1.2, job="The picture wraps onto a spinning globe: the world, a planet, everything at once.",
   keys="cc sphere sphere sphere filter vr plane to sphere globe ball orb", sfx=[])

# ---------------------------------------------------------------------------------------------- colour & grading
op("grade", "color", "grade", """
vec3 c=T(uv);c=c*P_GAIN+P_LIFT*(1.-c);c=pow(max(c,0.),vec3(1./P_GAMMA));c+=vec3(P_TEMP,0.,-P_TEMP)*.08+vec3(0.,P_TINT,0.)*.06;
c=(c-.5)*P_CONTRAST+.5;return sat(c,P_SAT);""",
   {"LIFT": .02, "GAMMA": 1.0, "GAIN": 1.0, "TEMP": 0.0, "TINT": 0.0, "CONTRAST": 1.1, "SAT": 1.15}, "hold", 3.0, blend=True,
   job="A full lift/gamma/gain, temperature, contrast and saturation grade.",
   keys="lumetri color 3 way color grade color correction color wheels levels curves gamma pedestal gain asc cdl procamp brightness contrast color balance grade photo filter kelvin", sfx=[])
op("teal_orange", "color", "grade", """
vec3 c=T(uv);float l=luma(c);vec3 g=mix(vec3(0.,.35,.45),vec3(1.,.6,.3),smoothstep(.15,.85,l));c=mix(c,overlay(c,g),.55);return sat((c-.5)*1.12+.5,1.12);""",
   {}, "hold", 3.0, blend=True, job="Blockbuster teal shadows and orange skin: cinematic, action, travel.", keys="teal orange cinematic look blockbuster looks film stocks california", sfx=[])
op("bleach_bypass", "color", "grade", """
vec3 c=T(uv);float l=luma(c);vec3 b=vec3(l);vec3 o=overlay(c,b);return mix(c,sat(o,.45),.85)*1.05;""", {}, "hold", 3.0, blend=True,
   job="Bleach bypass: silvery, desaturated, high contrast; war, grit, tension.", keys="bleach bypass bleachbypass bleach filter silver retention gritty", sfx=[])
op("cross_process", "color", "grade", """
vec3 c=T(uv);c.r=smoothstep(.05,.95,c.r);c.g=pow(c.g,.85);c.b=c.b*.7+.15;return sat(c,1.25);""", {}, "hold", 3.0, blend=True,
   job="Cross-processed film: yellow highlights, cyan shadows; a fashion shoot, 90s.", keys="cross processing cross process xpro lomo sixties nevada new york instant process", sfx=[])
op("day_for_night", "color", "grade", """
vec3 c=T(uv);float l=luma(c);vec3 n=vec3(.15,.25,.55)*pow(l,1.3)*1.4;return mix(c,n,.85)*(.7+.3*smoothstep(.6,1.,l));""", {}, "hold", 3.0,
   blend=True, job="Day turned into blue moonlit night: a secret, a mystery, sleep.", keys="day for night moonshadows night look moonlight noir blue wash", sfx=[])
op("duotone", "color", "grade", "vec3 c=T(uv);return mix(P_DARK,P_LIGHT,smoothstep(.05,.95,luma(c)));",
   {"DARK": (0.12, 0.02, 0.35), "LIGHT": (1.0, 0.55, 0.25)}, "hold", 2.0, blend=True,
   job="Two-colour poster duotone: editorial, Vox style, a brand palette.", keys="duotone colorize gradient colorize gradient map tint two strip colorama", sfx=[])
op("tritone", "color", "grade", """
vec3 c=T(uv);float l=luma(c);return l<.5?mix(P_DARK,P_MID,l*2.):mix(P_MID,P_LIGHT,l*2.-1.);""",
   {"DARK": (0.05, 0.05, 0.15), "MID": (0.75, 0.25, 0.3), "LIGHT": (1.0, 0.95, 0.8)}, "hold", 2.0, blend=True,
   job="Three-colour tone map: poster art, a dramatic grade.", keys="tritone quadtone multitone tritone dissolve split tone gradient tint", sfx=[])
op("thermal", "color", "grade", "vec3 c=T(uv);float l=luma(c);return hsv2rgb(vec3(.7-.7*l,1.,.4+.6*l));", {}, "hold", 1.2, blend=True,
   job="False-colour thermal camera: surveillance, predator vision, data.", keys="false color pseudocolor thermal infrared heat vision dog vision", sfx=[("digital-power-up", "start", -6)])
op("infrared", "color", "grade", """
vec3 c=T(uv);float g=c.g;return sat(vec3(.9*g+.3*c.r,.3*c.r+.2*g,.4*c.b+.1),1.3)+vec3(.08,0.,.05);""", {}, "hold", 3.0, blend=True,
   job="Infrared film: pink foliage, surreal landscape.", keys="infrared color infrared colorize - infrared aerochrome", sfx=[])
op("leave_color", "color", "grade", """
vec3 c=T(uv);vec3 h=rgb2hsv(c);float d=abs(fract(h.x-P_HUE+.5)-.5);float keep=smoothstep(P_RANGE,P_RANGE*.5,d)*smoothstep(.15,.35,h.y);
return mix(vec3(luma(c)),c*1.1,keep);""", {"HUE": 0.0, "RANGE": .08}, "hold", 2.0, blend=True,
   job="Everything goes grey except one colour (HUE 0 red, .33 green, .6 blue): the one thing that matters.",
   keys="leave color color pass selective color change color color key selective saturation sin city color pop", sfx=[])
op("hue_cycle", "color", "accent", "vec3 h=rgb2hsv(T(uv));h.x=fract(h.x+t*P_SPEED+P_SHIFT*k);return hsv2rgb(h);",
   {"SPEED": .5, "SHIFT": .3}, "hold", .8, blend=True, job="Hue rotates through the rainbow: psychedelic, euphoric, a party.",
   keys="rotate hue hue saturation colorama random colors chroma bands rainbow psyko", sfx=[])
op("posterize", "color", "grade", "vec3 c=T(uv);return floor(c*P_LEVELS+.5)/P_LEVELS;", {"LEVELS": 4}, "hold", 1.0, blend=True,
   job="Colour bands reduce to a few levels: pop art, screen print.", keys="posterize color reduce artist's poster paletteuse palette reduction", sfx=[])
op("threshold", "color", "accent", "float l=luma(T(uv));return vec3(smoothstep(P_LEVEL-.03,P_LEVEL+.03,l));",
   {"LEVEL": .5}, "hold", .5, blend=True, job="Hard black-and-white threshold: stark graphic, a stencil, a warning.",
   keys="threshold cc threshold threshold rgb stencil high contrast line art", sfx=[("sub_hit", "start", -4)])
op("solarize", "color", "accent", "vec3 c=T(uv);return mix(c,abs(c-P_LEVEL)*2.,step(P_LEVEL,c));", {"LEVEL": .5}, "hold", .6, blend=True,
   job="Solarised photograph: a surreal flip of the highlights, Man Ray.", keys="solarize invert solarize solarisation", sfx=[])
op("invert", "color", "accent", "return 1.-T(uv);", {}, "hold", .3, blend=True,
   job="Full negative: an upside-down idea, a shock.", keys="invert negative negative filter inverted shot color invert alpha", sfx=[("tear", "start", -6)])
op("mono_punch", "color", "grade", """
vec3 c=T(uv);float l=dot(c,vec3(P_R,P_G,P_B));l=smoothstep(.04,.96,l);return vec3(l);""", {"R": .45, "G": .45, "B": .1}, "hold", 1.0,
   blend=True, job="Contrasty black and white with a controlled channel mix: a sober truth, a memory.",
   keys="black & white black and white mono monochrome grayscale noir black-white b&w desaturate", sfx=[("sub_hit", "start", -6)])
op("sepia_vintage", "color", "grade", """
vec3 c=T(uv);float l=luma(c);vec3 s=vec3(l*1.07+.05,l*.88+.03,l*.68);return mix(c,s,.9)*(1.-.2*length(uv-.5));""", {}, "hold", 2.0,
   blend=True, job="Old sepia photograph: history, years ago, a grandparent.", keys="sepia colorize - sepia vintage toner cc toner old photo", sfx=[])
op("two_strip", "color", "grade", """
vec3 c=T(uv);float r=c.r;float gb=(c.g+c.b)*.5;return vec3(r,gb*.95,gb*.85+.03);""", {}, "hold", 3.0, blend=True,
   job="Early two-strip Technicolor: red-cyan vintage cinema.", keys="two strip vintagecolor2strip three strip vintagecolor3strip technicolor", sfx=[])
op("night_vision", "color", "grade", """
vec3 c=T(uv);float l=luma(c)*1.8+.05;float n=hash(uv*res+frame)*.25;float v=1.-length((uv-.5)*vec2(aspect,1.))*1.1;
return vec3(.1,1.,.25)*(l+n)*clamp(v,0.,1.)*(.9+.1*sin(uv.y*res.y*1.5));""", {}, "hold", 1.5, blend=True,
   job="Green night-vision goggles: a covert op, surveillance at night.", keys="night vision nightvision green goggles surveillance", sfx=[("digital-power-up", "start", -6)])
op("x_ray", "color", "grade", "float l=1.-luma(T(uv));return vec3(.75,.9,1.)*pow(l,1.4)*1.2;", {}, "hold", 1.0, blend=True,
   job="X-ray look: see inside, the hidden structure, analysis.", keys="x-ray xray x ray inside", sfx=[])
op("color_wash", "color", "grade", """
vec3 c=T(uv);vec3 g=mix(P_A,P_B,uv.x*.6+uv.y*.4);return screen(c*.9,g*.5);""", {"A": (0.95, 0.2, 0.45), "B": (0.2, 0.4, 1.0)}, "hold", 2.0,
   blend=True, job="A gradient colour wash over the frame: music video, dreamy pop.",
   keys="color wash gradient overlay colorize - blue wash gradient ramp 4-color gradient color gradient ramp dual gradient nd gradient radial tint gels", sfx=[])
op("vibrance_pop", "color", "grade", """
vec3 c=T(uv);vec3 h=rgb2hsv(c);h.y=clamp(h.y+P_AMOUNT*(1.-h.y)*h.y*2.,0.,1.);return hsv2rgb(h);""", {"AMOUNT": .8}, "hold", 1.0, blend=True,
   job="Colours surge without clipping skin: the answer, colour returns.", keys="vibrance saturation color pop enhancing contrast - saturation hue/saturation selective saturation", sfx=[("shimmer-short-soft", "start", -8)])
op("film_print", "color", "grade", """
vec3 c=T(uv);c=c/(1.+c*.35)*1.25;c=smoothstep(-.05,1.05,c);c=mix(c,vec3(luma(c)),.12)+vec3(.035,.025,.0);return c*(.93+.07*hash(uv*res+frame));""",
   {}, "hold", 3.0, blend=True, job="Film print emulation: soft highlight roll-off, faded blacks, warm grain.",
   keys="film emulation film process fast film process film stocks develop photographic looks film effect film look log tone mapping tonemap", sfx=[])

# ---------------------------------------------------------------------------------------------- stylize
op("find_edges", "texture", "accent", "float e=smoothstep(.05,.5,sobel(uv).x);return mix(vec3(1.-e),vec3(e),P_DARK);",
   {"DARK": 0}, "hold", .6, blend=True, job="Only the outlines remain, like a pencil drawing: a blueprint, a plan.",
   keys="find edges edges filter edge detect edgedetect edgesindirection edge detect double line art sobel", sfx=[])
op("emboss", "texture", "accent", "vec3 e=sobel(uv);return vec3(.5+(e.y+e.z)*P_DEPTH);", {"DEPTH": .7}, "hold", .6, blend=True,
   job="Embossed relief like a coin or a stamp.", keys="emboss color emboss relief bevel embossshiny indent extrude emboss", sfx=[])
op("cartoon", "texture", "grade", """
vec3 c=gauss(uv,2.5/res.y);vec3 h=rgb2hsv(c);h.z=floor(h.z*P_LEVELS+.5)/P_LEVELS;h.y=min(1.,h.y*1.3);vec3 o=hsv2rgb(h);
float e=smoothstep(.18,.35,sobel(uv).x);return o*(1.-e);""", {"LEVELS": 5}, "hold", 1.2, blend=True,
   job="Cel-shaded cartoon with ink lines: comic energy, animated world.", keys="cartoon cartooner cartoon look cartoonpaint comic comic filter cel toon", sfx=[])
op("halftone", "texture", "grade", """
float s=P_CELL/res.y;vec2 q=rot(P_ANGLE)*(uv*vec2(aspect,1.));vec2 g=floor(q/s);vec2 f=fract(q/s)-.5;
vec2 cc=(rot(-P_ANGLE)*((g+.5)*s))/vec2(aspect,1.);vec3 c=T(cc);float r=sqrt(1.-luma(c))*.62;
float d=smoothstep(r,r-.08,length(f));return mix(vec3(1.,.98,.92),c*(P_COLOR)+vec3(.08)*(1.-P_COLOR),d);""",
   {"CELL": 10, "ANGLE": .5, "COLOR": 1.0}, "hold", 1.2, blend=True,
   job="Print halftone dots: comic book, newspaper, pop art, Vox editorial.",
   keys="halftone halftonecolor halftonerings circle screen dot screen newsprint line screen hatched screen pop art", sfx=[])
op("led_matrix", "texture", "grade", """
float s=P_CELL/res.y;vec2 q=uv*vec2(aspect,1.);vec2 g=floor(q/s);vec2 f=fract(q/s)-.5;vec3 c=T((g+.5)*s/vec2(aspect,1.));
return c*smoothstep(.45,.3,length(f))*1.4;""", {"CELL": 9}, "hold", 1.2, blend=True,
   job="An LED billboard of glowing dots: a stadium screen, a retro display.", keys="led super led dot matrix led screen pixels scoreboard", sfx=[("digital-power-up", "start", -6)])
op("mosaic", "texture", "accent", "vec2 s=vec2(P_CELL*k+1.)/res;vec2 q=(floor(uv/s)+.5)*s;return T(q);", {"CELL": 40}, "swell", .4,
   job="Pixel blocks: entering a game, censorship, a digital world.", keys="mosaic pixellate pixelate pixelize tile mosaic pixel motion pixelated pixel art", sfx=[("digital-glitch-clear", "peak", -3)])
op("hex_mosaic", "texture", "grade", """
float s=P_CELL/res.y;vec2 p=uv*vec2(aspect,1.)/s;vec2 r=vec2(1.,1.732);vec2 h=r*.5;vec2 a=mod(p,r)-h;vec2 b=mod(p-h,r)-h;
vec2 g=dot(a,a)<dot(b,b)?p-a:p-b;return T(g*s/vec2(aspect,1.));""", {"CELL": 22}, "hold", 1.0, blend=True,
   job="Honeycomb mosaic: insect eye, a tech skin.", keys="hextile cc hextile hexagon flyseyehex fly's eye insect eye honeycomb", sfx=[])
op("crystallize", "texture", "grade", """
vec2 p=uv*vec2(aspect,1.)*P_SCALE;vec2 i=floor(p);float md=9.;vec2 best=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
vec2 g=i+vec2(x,y);vec2 o=g+vec2(hash(g),hash(g+7.));float d=length(p-o);if(d<md){md=d;best=o;}}return T(best/P_SCALE/vec2(aspect,1.));""",
   {"SCALE": 28}, "hold", 1.0, blend=True, job="Voronoi crystal facets: shattered glass, a gem, a stylised memory.",
   keys="crystallize crystal voronoi cell pattern cellular shatter facets stained glass", sfx=[])
op("ascii_glyphs", "texture", "grade", """
float s=P_CELL/res.y;vec2 q=uv*vec2(aspect,1.);vec2 g=floor(q/s);vec2 f=fract(q/s);vec3 c=T((g+.5)*s/vec2(aspect,1.));float l=luma(c);
vec2 b=floor(f*5.);float bit=hash(b+floor(l*8.)*13.+1.);float on=step(1.-l*1.1,bit)*step(.08,f.x)*step(.08,f.y);return mix(vec3(0.),c*1.3+.1,on);""",
   {"CELL": 12}, "hold", 1.0, blend=True, job="The picture rebuilt from text-like glyphs: hackers, terminal, matrix.",
   keys="ascii text screen matrix code glyph data stream terminal", sfx=[("digital-scramble", "start", -6)])
op("crosshatch", "texture", "grade", """
float l=luma(T(uv));vec2 p=uv*res/P_SPACING;float h=1.;if(l<.8)h*=step(.15,abs(fract(p.x+p.y)-.5));if(l<.6)h*=step(.15,abs(fract(p.x-p.y)-.5));
if(l<.4)h*=step(.15,abs(fract(p.x)-.5));if(l<.2)h*=step(.15,abs(fract(p.y)-.5));return vec3(h)*vec3(1.,.97,.9);""", {"SPACING": 7}, "hold", 1.0,
   blend=True, job="Pen crosshatching: an illustrated diary, an etching, an old manual.", keys="crosshatch etching hatched sketch pen ink engraving", sfx=[])
op("pencil_sketch", "texture", "grade", """
float e=smoothstep(.04,.4,sobel(uv).x);float g=fbm(uv*res/vec2(3.,40.));float l=luma(T(uv));
return vec3(1.,.98,.94)*(1.-e*.85)*(.85+.15*smoothstep(.2,.8,l))-vec3(g*.06);""", {}, "hold", 1.2, blend=True,
   job="Graphite pencil sketch on paper: a plan, a design, imagination.", keys="pencil sketch sketch charcoal sketch line art hand drawn effect drawing chalk brush chalk", sfx=[])
op("oil_paint", "texture", "grade", """
vec2 e=px()*P_RADIUS;vec3 m[4];vec3 s2[4];for(int q=0;q<4;q++){m[q]=vec3(0);s2[q]=vec3(0);}
for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 o=vec2(float(i),float(j))/3.*e;vec3 a=T(uv+o*vec2(-1,-1));vec3 b=T(uv+o*vec2(1,-1));
vec3 c=T(uv+o*vec2(-1,1));vec3 d=T(uv+o);m[0]+=a;s2[0]+=a*a;m[1]+=b;s2[1]+=b*b;m[2]+=c;s2[2]+=c*c;m[3]+=d;s2[3]+=d*d;}
vec3 best=m[0]/16.;float bv=1e9;for(int q=0;q<4;q++){vec3 mu=m[q]/16.;vec3 v=abs(s2[q]/16.-mu*mu);float vs=v.r+v.g+v.b;if(vs<bv){bv=vs;best=mu;}}return best;""",
   {"RADIUS": 5}, "hold", 1.5, blend=True, job="Painterly oil brush strokes: art, a gallery, a dream painting.",
   keys="oil paint brush strokes brush oil autopaint water color watercolor painterly kuwahara paint", sfx=[])
op("scanlines", "texture", "texture", "vec3 c=T(uv);return c*(1.-P_DEPTH*k*(.5+.5*sin(uv.y*res.y*PI/P_PITCH)));",
   {"PITCH": 3, "DEPTH": .45}, "hold", 1.5, job="Monitor scanlines: inside a screen, broadcast, retro tech.",
   keys="scanline scanlines scanlinesmono interlace broadcast lines", sfx=[])
op("crt_tube", "texture", "texture", """
vec2 d=uv-.5;vec2 q=.5+d*(1.+dot(d,d)*.35*k);vec3 c=T(q);float m=mod(gl_FragCoord.x,3.);vec3 mask=vec3(m<1.?1.:.7,m>=1.&&m<2.?1.:.7,m>=2.?1.:.7);
c*=mix(vec3(1.),mask,.5*k)*(1.-.35*k*(.5+.5*sin(q.y*res.y*2.)));c*=smoothstep(.75,.35,length(d*vec2(1.,1.1)));
return any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))?vec3(0.):c*1.15;""", {}, "hold", 1.5,
   job="Curved CRT television with RGB phosphor mask: the 80s, an old broadcast.", keys="crt tube tv phosphor bad tv old tv damaged tv tv power", sfx=[("digital-power-up", "start", -6)])
op("vhs_tape", "texture", "texture", """
float y=uv.y;float tr=smoothstep(.02,0.,abs(y-fract(t*.3)))*.02;vec2 p=uv+vec2(tr+(noise(vec2(y*80.,t*20.))-.5)*.004*k,0.);
vec3 c=vec3(T(p+vec2(.004*k,0.)).r,T(p).g,T(p-vec2(.004*k,0.)).b);c=sat(c,.8);c+=(hash(uv*res+frame)-.5)*.12*k;
c+=vec3(1.)*smoothstep(.006,0.,abs(y-fract(t*.3+.5)))*.4*k;return mix(c,c*vec3(1.02,.97,1.05),k);""", {}, "hold", 1.5,
   job="Worn VHS tape: chroma bleed, tracking noise; the past, a home video, a flashback.",
   keys="vhs vhs damage vhsdamage vhs flicker bad tv tape tracking home video retro", sfx=[("digital-static", "start", -8)])
op("glitch_blocks", "glitch", "accent", """
float st=floor(t*P_RATE);vec2 b=floor(uv*vec2(P_COLS,P_ROWS));float h=hash(b+st);vec2 p=uv;
if(h>1.-.35*k){p.x+=(hash(b+st+1.)-.5)*.25*k;}float sp=(hash(vec2(st,b.y))-.5)*.03*k;
vec3 c=vec3(T(p+vec2(sp,0.)).r,T(p).g,T(p-vec2(sp,0.)).b);if(h>1.-.08*k)c=vec3(hash(b+st+4.),hash(b+st+5.),hash(b+st+6.));return c;""",
   {"RATE": 14, "COLS": 10, "ROWS": 22}, "hit", .45, job="Digital block glitch with torn colour: error, a lie, AI, hacking.",
   keys="video glitch digital glitch glitch digitaldamage jpegdamage cross glitch block load damaged pixelmosh", sfx=[("digital-glitch-clear", "start", 0)])
op("datamosh", "glitch", "accent", """
vec3 c=T(uv);vec3 pv=TP(uv);vec2 m=(vec2(luma(c)-luma(TP(uv+vec2(.01,0.))),luma(c)-luma(TP(uv+vec2(0.,.01)))))*P_PUSH;
vec3 f=TF(uv-m*k);float keep=step(.5,hash(floor(uv*vec2(16.,9.))+floor(t*3.)))*k;return mix(c,f,keep*.9);""", {"PUSH": .15}, "hold", .9,
   feedback=True, job="Datamosh: motion smears pixels of the previous image into the new one; a broken file, a fever.",
   keys="datamosh pixel mosh pixelmosh mosh compression feedback time displace frame blend", sfx=[("digital-corrupt", "start", -3)])
op("pixel_sort", "glitch", "accent", """
vec3 c=T(uv);float l=luma(c);vec3 best=c;for(int i=1;i<32;i++){vec2 q=uv-vec2(0.,float(i)*P_LEN/32.);vec3 s=T(q);if(luma(s)>P_THRESH&&luma(s)>luma(best))best=s;}
return l>P_THRESH*.6?mix(c,best,k):c;""", {"LEN": .25, "THRESH": .6}, "hold", .8, job="Pixel-sorted streaks from the brights: glitch art, melting light.",
   keys="pixel sort pixelsort sort smear streak melt", sfx=[])
op("risograph", "texture", "grade", """
float l=luma(T(uv));float l2=luma(T(uv+vec2(.004,.003)));float g=hash(uv*res);float a=step(g*.8+.1,1.-l);float b=step(g*.7+.15,1.-l2);
vec3 paper=vec3(.97,.94,.88);return paper*(1.-a*(1.-P_INK1))*(1.-b*.5*(1.-P_INK2));""",
   {"INK1": (0.95, 0.25, 0.45), "INK2": (0.15, 0.45, 0.95)}, "hold", 1.5, blend=True,
   job="Misregistered two-ink risograph print: zine, indie poster, editorial.", keys="risograph print misregistration screen print zine printed spray paint", sfx=[])
op("zebra", "texture", "accent", """
vec3 c=T(uv);float l=luma(c);float s=step(.5,fract((uv.x+uv.y)*res.y/P_PITCH+t*2.));return mix(c,vec3(s),step(P_LEVEL,l)*k);""",
   {"PITCH": 14, "LEVEL": .85}, "hold", .8, job="Zebra stripes on the highlights: a camera viewfinder, overexposure warning.",
   keys="zebra zebrafy zebrafycolor stripes highlight warning", sfx=[])
op("watercolor", "texture", "grade", """
vec2 w=(vec2(fbm(uv*6.),fbm(uv*6.+3.))-.5)*.012;vec3 c=gauss(uv+w,5./res.y);float e=smoothstep(.05,.3,sobel(uv+w).x);
float paper=fbm(uv*res/12.);return mix(c,c*c,e*.6)*(.92+.1*paper)+vec3(.04);""", {}, "hold", 1.5, blend=True,
   job="Watercolour wash with bleeding edges and paper: a fairytale, a soft memory.", keys="water color watercolor wash paint bleed aquarelle", sfx=[])

# ---------------------------------------------------------------------------------------------- texture & grain
op("film_grain", "texture", "texture", "vec3 c=T(uv);float g=hash(uv*res+frame*1.37)-.5;return c+g*P_AMOUNT*k*(1.-luma(c)*.5);",
   {"AMOUNT": .14}, "hold", 2.0, job="Organic film grain: a documentary, real footage, analogue feel.",
   keys="grain film grain add grain match grain ultragrain grainstatic noise add noise noise hls noise filter", sfx=[])
op("dust_scratches", "texture", "texture", """
vec3 c=T(uv);float sx=hash1(floor(t*24.));float line=smoothstep(.0015,0.,abs(uv.x-sx))*step(.5,hash1(floor(t*24.)+3.));
float d=step(.9985,hash(floor(uv*res/3.)+floor(t*24.)));return c*(1.-line*.6*k)+vec3(d)*k*.8;""", {}, "hold", 2.0,
   job="Dust specks and vertical scratches on old film: an archive, history.", keys="dust and scratches film damage filmdamage scratchy film dust bad film old film", sfx=[])
op("film_damage", "texture", "texture", """
vec3 c=T(uv+vec2(0.,(noise(vec2(t*6.,0.))-.5)*.006*k));float f=1.-.18*k*noise(vec2(t*20.,3.));c=sat(c,1.-.4*k)*f;
c=mix(c,c*vec3(1.05,.95,.8),k*.6);c+=(hash(uv*res+frame)-.5)*.1*k;float v=smoothstep(.85,.3,length((uv-.5)*vec2(aspect,1.)));return c*mix(1.,v,k*.7);""",
   {}, "hold", 2.0, job="Projected old-film look: weave, flicker, fade, grain and vignette.",
   keys="film damage burn film film grunge old film bad film gate weave projector", sfx=[])
op("paper_texture", "texture", "texture", """
vec3 c=T(uv);float p=fbm(uv*res/6.)*.6+fbm(uv*res/60.)*.4;vec3 paper=vec3(.96,.93,.86)*(.88+.18*p);return mix(c,c*paper*1.08,k);""", {}, "hold", 2.0,
   job="Printed on paper: an editorial poster, a scrapbook, Vox style.", keys="paper texture texturize paper-texture composite grunge textures paper", sfx=[])
op("vignette", "texture", "grade", "vec3 c=T(uv);float d=length((uv-.5)*vec2(aspect/1.3,1.));return c*mix(1.,smoothstep(P_SIZE,P_SIZE-.5,d),k*P_DEPTH);",
   {"SIZE": .95, "DEPTH": .85}, "hold", 3.0, job="Darkened edges pull the eye to the centre.", keys="vignette cc vignette noisy vignette vignette lighting center spot", sfx=[])
op("grunge_overlay", "texture", "texture", """
vec3 c=T(uv);float g=fbm(uv*vec2(aspect,1.)*8.);float s=smoothstep(.55,.75,fbm(uv*30.));return c*(1.-k*.35*s)*(1.-k*.2*(1.-g));""", {}, "hold", 2.0,
   job="Dirty grunge texture over the picture: punk, horror, rough.", keys="grunge edge grunge cracked dirty texture grime rough", sfx=[])

# ---------------------------------------------------------------------------------------------- tiling & framing
op("tile_grid", "distort", "frame", "vec2 q=fract(uv*P_N);return mix(T(uv),T(q),clamp(k,0.,1.));", {"N": 3}, "hold", .8,
   job="The frame repeats as a grid: many options, scale, mass production.", keys="tile motion tile cc tiler repetile tile filter grid of images repeat warprepeat", sfx=[])
op("mirror_tile", "distort", "frame", "vec2 q=mir(uv*P_N+vec2(t*P_DRIFT,0.));return mix(T(uv),T(q),clamp(k,0.,1.));",
   {"N": 2, "DRIFT": .15}, "hold", 1.0, job="Mirrored tiles drifting sideways: hypnotic loops, a pattern world.",
   keys="mirror tile motion tile kaleidotile triangle tile parallelogram tile perspective tile roman tile", sfx=[])
op("flys_eye", "distort", "frame", """
float n=P_N;vec2 q=uv*vec2(aspect,1.)*n;vec2 g=floor(q);vec2 f=fract(q)-.5;float m=smoothstep(.5,.45,length(f));
vec3 c=T(.5+f*.9/vec2(aspect,1.)*1.2);return mix(T(uv),c*m,clamp(k,0.,1.));""", {"N": 2.5}, "hold", 1.0,
   job="Fly's-eye: many round copies of the picture, an insect's view, surveillance.", keys="flyseyecircles flyseyerect flys eye insect eye compound eye", sfx=[])
op("split_panels", "camera", "frame", """
float n=P_N;float i=floor(uv.x*n);vec2 q=vec2(fract(uv.x*n)/n+.5-.5/n,uv.y+(i-floor(n*.5))*P_OFFSET*k);
float gap=step(P_GAP,fract(uv.x*n))*step(fract(uv.x*n),1.-P_GAP);return mix(vec3(.02),T(q),gap);""", {"N": 3, "OFFSET": .08, "GAP": .006}, "hold", 1.0,
   job="The shot splits into vertical panels offset in time-like steps: a comparison, a split screen.",
   keys="split screen split screen merge comparison split-screen panels triptych stack multi-panel cc split", sfx=[("whoosh-fast-medium", "start", -6)])
op("letterbox", "camera", "frame", "float b=P_BAR*k;return (uv.y<b||uv.y>1.-b)?vec3(0.):T(uv);", {"BAR": .12}, "hold", 2.0,
   job="Cinema bars slide in: we are in a movie now, a serious beat.", keys="widescreen letterbox cinema bars widescreen filter crop edges bars", sfx=[])
op("frame_inset", "camera", "frame", """
float s=1.-.22*k;vec2 q=(uv-.5)/s+.5;vec3 bg=gauss(uv,24./res.y)*.45;float inside=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
float border=inside*(1.-step(.012,q.x)*step(q.x,.988)*step(.012,q.y)*step(q.y,.988));return mix(bg,mix(T(q),vec3(1.),border),inside);""", {}, "hold", 1.2,
   job="The shot shrinks into a framed photo over its own blurred copy: a memory card, evidence, a quote.",
   keys="inset video framed frame within a frame fly to inset picture in picture simple border borders composition border postage stamp", sfx=[("whoosh-fast-medium", "start", -6)])

# ---------------------------------------------------------------------------------------------- generators / overlays
op("speed_lines", "light", "overlay", """
vec3 c=T(uv);vec2 d=(uv-.5)*vec2(aspect,1.);float a=atan(d.y,d.x);float r=length(d);float n=hash(vec2(floor(a*P_COUNT/PI),floor(t*16.)));
float line=step(.55,n)*smoothstep(.18,.6,r);return mix(c,vec3(1.),line*k*.85);""", {"COUNT": 60}, "hold", .6,
   job="Anime speed lines rushing to the centre: shock, intensity, a manga moment.", keys="speed lines manga lines anime radial red speed radial lines sunburst", sfx=[("whoosh-fast-hard", "start", -4)])
op("grid_overlay", "texture", "overlay", """
vec3 c=T(uv);vec2 g=abs(fract(uv*vec2(aspect,1.)*P_N)-.5);float l=smoothstep(.49,.5,max(g.x,g.y));return mix(c,P_COLOR,l*k*.6);""",
   {"N": 8, "COLOR": (0.4, 0.9, 1.0)}, "hold", 1.5, job="A measuring grid over the picture: analysis, blueprint, data.",
   keys="grid grid generator grid of crosses checkerboard measurement graph paper", sfx=[])
op("embers", "light", "overlay", """
vec3 c=T(uv);vec3 s=vec3(0);for(int i=0;i<40;i++){float fi=float(i);vec2 p=vec2(hash1(fi)+sin(t*.8+fi)*.03,fract(hash1(fi+2.)-t*(.08+.12*hash1(fi+4.))));
float d=length((uv-p)*vec2(aspect,1.));s+=vec3(1.,.45,.12)*smoothstep(.006,0.,d)*1.5+vec3(1.,.3,.05)*smoothstep(.03,0.,d)*.15;}return c+s*k;""", {}, "hold", 2.0,
   job="Glowing embers rise through the frame: fire, war, passion, aftermath.", keys="cinders embers sparks fire particles burst muzzle flash particle", sfx=[])
op("snowfall", "light", "overlay", """
vec3 c=T(uv);float s=0.;for(int l=0;l<3;l++){float sc=8.+float(l)*10.;vec2 q=uv*vec2(aspect,1.)*sc+vec2(sin(t+float(l))*.5,-t*(1.5+float(l)));
vec2 g=floor(q);vec2 f=fract(q)-.5+vec2(hash(g)-.5,hash(g+1.)-.5)*.6;s+=smoothstep(.08-.02*float(l),0.,length(f))*step(.6,hash(g+2.));}return c+vec3(s)*k*.9;""", {}, "hold", 2.0,
   job="Falling snow over the picture: winter, Christmas, quiet magic.", keys="snow snowfall cc snowfall snowflakes", sfx=[])
op("rainfall", "texture", "overlay", """
vec3 c=T(uv);vec2 q=uv*vec2(90.,8.)+vec2(0.,t*P_SPEED);vec2 g=floor(q);float f=fract(q.y);float r=step(.93,hash(g))*smoothstep(0.,.4,f)*smoothstep(1.,.6,f);
return c*(1.-.1*k)+vec3(.75,.8,.9)*r*k*.5;""", {"SPEED": 40}, "hold", 2.0, job="Rain streaks: sadness, a storm, noir.",
   keys="rain rainfall cc rainfall drizzle cc drizzle storm", sfx=[])
op("caustics", "light", "overlay", """
vec3 c=T(uv);vec2 p=uv*vec2(aspect,1.)*6.;float v=0.;for(int i=0;i<3;i++){p+=vec2(sin(p.y+t*.9),cos(p.x+t*.7));v+=sin(p.x)*cos(p.y);}
float l=pow(abs(v)/3.,6.)*.9;return screen(c,vec3(.45,.8,1.)*l*k);""", {}, "hold", 2.0, job="Underwater light caustics dancing over everything: a pool, the sea, calm.",
   keys="caustics caustics generator underwater water light pool", sfx=[])
op("fog_drift", "texture", "overlay", """
vec3 c=T(uv);float f=fbm(uv*vec2(aspect,1.)*2.5+vec2(t*.1,0.));f=smoothstep(.3,.9,f);return mix(c,vec3(.85,.88,.92),f*P_DENSITY*k);""",
   {"DENSITY": .6}, "hold", 2.0, job="Drifting fog: mystery, a morning, an unknown place.",
   keys="fog smoke & fog smoke fog 3d double fog mist zfog haze clouds smoke rising smoke - drifting fog lights", sfx=[])
op("aurora", "light", "overlay", """
vec3 c=T(uv);float a=0.;for(int i=0;i<3;i++){float fi=float(i);float y=.25+.08*fi+.06*sin(uv.x*6.+t*(.6+.2*fi)+fi);a+=smoothstep(.09,0.,abs(uv.y-y))*fbm(vec2(uv.x*8.,t*.4+fi));}
return screen(c,vec3(.2,1.,.6)*a*k*.9+vec3(.5,.2,1.)*a*k*.3*uv.x);""", {}, "hold", 2.0, job="Aurora curtains over the sky: wonder, the north, a calm awe.",
   keys="aurora northern lights sky", sfx=[])
op("burn_edges", "light", "accent", """
vec3 c=T(uv);float d=length((uv-.5)*vec2(aspect,1.));float n=fbm(uv*5.+t*.7);float e=smoothstep(.85-.5*k,1.1-.5*k,d+n*.35);
vec3 fire=mix(vec3(1.,.55,.1),vec3(1.,.95,.6),n);return mix(c,fire*1.4,e*k);""", {}, "swell", .9,
   job="The frame burns in from the edges: a chapter closing, a memory ending, film catching fire.",
   keys="film burn burnt film filmburn burn alpha film burn transition burn chroma fire", sfx=[("whoosh-slow-hard", "peak", -6)])

# ---------------------------------------------------------------------------------------------- time (uses history)
op("echo_feedback", "time", "time", "vec3 c=T(uv);return max(c,TF(uv)*P_DECAY*clamp(k,0.,1.));", {"DECAY": .88}, "hold", .9, feedback=True,
   job="Bright trails linger after movement: speed, a dream, everything at once.",
   keys="echo echo filter trails trails basic trails filter echo glow feedback lagfun motion trails", sfx=[("whoosh-medium-hard", "start", -8)])
op("trails_zoom", "time", "time", """
vec3 c=T(uv);vec3 f=TF(.5+(uv-.5)*P_SCALE);return mix(c,max(c,f*.92),clamp(k,0.,1.));""", {"SCALE": .97}, "hold", .9, feedback=True,
   job="Feedback tunnel: the last frames zoom outward behind the new one; a trip, a warp jump.",
   keys="feedback feedbackbubble feedbackdistort trailsdiffuse tunnel zoom trail", sfx=[("whoosh-slow-hard", "start", -6)])
op("time_rgb", "time", "accent", "return vec3(T(uv).r,TP(uv).g,TF(uv).b);", {}, "hold", .6, feedback=True,
   job="Colour channels from different moments: moving parts split into RGB ghosts.", keys="timewarprgb time warp rgb rgb trails channel delay", sfx=[])
op("motion_glow", "time", "accent", """
vec3 c=T(uv);float m=length(c-TP(uv));return c*(1.-.6*k)+vec3(.4,.9,1.)*smoothstep(.04,.25,m)*1.5*k;""", {}, "hold", .8,
   job="Only what moves lights up: a sensor, an x-ray of motion, surveillance.", keys="motion detect motiondetect time difference difference matte motion key", sfx=[])
op("strobe", "light", "accent", "vec3 c=T(uv);float on=step(.5,fract(t*P_RATE));return mix(c,mix(c*.15,vec3(1.),P_WHITE),on*k);",
   {"RATE": 8, "WHITE": 0}, "hold", .5, job="Strobe light flashing: a club, panic, a raid. Keep under three flashes per second for comfort.",
   keys="strobe strobe light strobe filter flicker opacity flash blinking", avoid="photosensitive viewers: keep the rate low", sfx=[])
op("posterize_time", "time", "accent", "return mod(frame,P_HOLD)<.5?T(uv):TF(uv);", {"HOLD": 3}, "hold", .8, feedback=True,
   job="Choppy stepped motion (shoot on threes): stop-motion, a stutter, a dream.",
   keys="posterize time step printing stepped motion stop-motion jitter frames jitterframes pixilation", sfx=[])

# ---------------------------------------------------------------------------------------------- camera (2D)
op("punch_in", "camera", "camera", "vec2 c=vec2(P_CX,P_CY);return T(c+(uv-c)/(1.+P_ZOOM*k));", {"CX": .5, "CY": .5, "ZOOM": .18}, "hit", .4,
   job="Snap zoom-in on the punch word, then settle.", keys="punch-in punch in closer push in grow scale up snap zoom digital zoom magnify zoom forward", sfx=[("sub_hit", "start", -2)])
op("pull_out", "camera", "camera", "vec2 c=vec2(.5);return T(c+(uv-c)*(1.+P_ZOOM*k));", {"ZOOM": .25}, "hold", .6,
   job="Pull back to reveal more of the world (mirrored edges fill the frame).", keys="zoom out pull back pull-back shrink scale down zoom away dolly out", sfx=[("whoosh-slow-hard", "start", -8)])
op("dutch_tilt", "camera", "camera", """
vec2 d=(uv-.5)*vec2(aspect,1.);d=rot(P_ANGLE*k)*d/(1.+.15*k);return T(.5+d/vec2(aspect,1.));""", {"ANGLE": .14}, "hold", 1.0,
   job="The horizon tilts: unease, something is wrong, a villain.", keys="dutch angle dutch tilt canted rotate tilt", sfx=[])
op("handheld", "camera", "camera", """
float tt=t*P_SPEED;vec2 o=vec2(fbm(vec2(tt,1.))-.5,fbm(vec2(tt,8.))-.5)*P_AMP*k;float a=(fbm(vec2(tt,4.))-.5)*.02*k;
vec2 d=(uv-.5+o)*vec2(aspect,1.);d=rot(a)*d/1.04;return T(.5+d/vec2(aspect,1.));""", {"SPEED": 1.2, "AMP": .03}, "hold", 3.0,
   job="Organic handheld camera drift: documentary, UGC, intimacy, urgency.", keys="handheld handheld shot wiggle camera motion drift camera shake casual wiggle position", sfx=[])
op("whip_pan", "camera", "cut", """
float s=sin(u*PI);vec2 d=vec2(1.,0.)*P_LENGTH*s/aspect;vec3 acc=vec3(0);vec2 base=uv+vec2((u-.5)*P_TRAVEL*s,0.);
for(int i=0;i<28;i++){acc+=T(base+d*(float(i)/27.-.5));}return acc/28.;""", {"LENGTH": .35, "TRAVEL": .6}, "swell", .32, centre="around",
   job="Whip-pan across the cut: moving on, next, energy.", keys="whip pan whip-pan transition swish pan whip whiplash mochawhip swish3d swish", sfx=[("whoosh-fast-hard", "peak", 0)])
op("crash_zoom", "camera", "cut", """
float s=sin(u*PI);vec2 c=vec2(.5);vec2 q=c+(uv-c)/(1.+P_ZOOM*s);vec3 acc=vec3(0);for(int i=0;i<24;i++){float f=1.-.25*s*float(i)/23.;acc+=T(c+(q-c)*f);}return acc/24.;""",
   {"ZOOM": 1.4}, "swell", .4, centre="around", job="Crash zoom through the cut into the next shot.",
   keys="crash zoom cross zoom zoom transition zoom-through hyper push hyperpush hyperpull zoom blur dissolve light zoom", sfx=[("move-zoom-in", "peak", -2), ("boom-hit-soft", "peak", -6)])
op("dolly_zoom", "camera", "camera", """
vec2 d=(uv-.5)*vec2(aspect,1.);float r=length(d);float z=P_AMOUNT*k*(u-.5)*2.;vec2 q=d*(1.+z*(r-.25));return T(.5+q/vec2(aspect,1.));""",
   {"AMOUNT": .6}, "hold", 1.2, job="Vertigo (dolly zoom): the background stretches while the subject holds; a realisation.",
   keys="dolly zoom vertigo zolly trombone", sfx=[("whoosh-slow-hard", "start", -6)])
op("barrel_roll", "camera", "cut", """
vec2 d=(uv-.5)*vec2(aspect,1.);float s=sin(u*PI);d=rot(P_TURNS*2.*PI*u*u*(3.-2.*u))*d/(1.+.5*s);vec3 c=T(.5+d/vec2(aspect,1.));return c;""",
   {"TURNS": 1.0}, "swell", .45, centre="around", job="A full barrel roll through the cut: a flip in the story, a twist.",
   keys="roll spin transition 3d roll spin motion barrel roll rotate over time spin in zoom - 2d spin spin loop", sfx=[("whoosh-medium-hard", "peak", -2)])
op("ken_burns", "camera", "camera", "vec2 c=vec2(P_CX,P_CY);return T(c+(uv-c)/(1.+P_ZOOM*u)+vec2(P_PAN*u,0.));",
   {"CX": .5, "CY": .5, "ZOOM": .12, "PAN": .02}, "hold", 3.0, job="Slow push and pan over a still: documentary, archive photos.",
   keys="ken burns pan and zoom drift over time slow push dolly in pedestal truck", sfx=[])
op("perspective_tilt", "camera", "camera", """
vec2 p=uv-.5;float a=P_ANGLE*k;float z=1.+p.y*sin(a)*1.2;vec2 q=vec2(p.x/z,p.y*cos(a)/z)*1.05;vec3 c=T(q+.5);
float inside=step(abs(q.x),.5)*step(abs(q.y),.5);return mix(vec3(.02),c,inside);""", {"ANGLE": .6}, "hold", 1.0,
   job="The picture tilts back like a card on a table: a 3D layout, a map, a document.",
   keys="3d rotate basic 3d perspective corner pin power pin warpperspective cc slant 3d tilt card flip", sfx=[("whoosh-fast-medium", "start", -8)])
op("squash_bounce", "camera", "camera", """
float b=sin(u*PI*3.)*exp(-u*3.)*P_AMOUNT*k;vec2 q=(uv-vec2(.5,1.))*vec2(1.+b,1.-b)+vec2(.5,1.);return T(q);""", {"AMOUNT": .25}, "hit", .6,
   job="The whole frame squashes and bounces like jelly: playful, cartoon, a pop.", keys="scale bounce bounce in bungee jelly squash stretch wiggle - gelatin rubber", sfx=[("pop", "start", -6)])

# ---------------------------------------------------------------------------------------------- hooks (frame 0)
op("reality_tear", "hook", "hook", """
float s=k;vec2 d=(uv-.5)*vec2(aspect,1.);float r=length(d);vec2 q=d*(1.-.35*s*smoothstep(.7,0.,r));q=rot(s*1.2*smoothstep(.6,0.,r))*q;
vec2 p=.5+q/vec2(aspect,1.);float band=step(1.-.4*s,hash(vec2(floor(uv.y*30.),floor(t*20.))));p.x+=band*(hash1(floor(uv.y*30.))-.5)*.2*s;
vec3 c=vec3(T(p+vec2(.02*s,0.)).r,T(p).g,T(p-vec2(.02*s,0.)).b);return c+vec3(.9,.95,1.)*pow(s,3.)*.6;""", {}, "slam", .75,
   job="Frame 0: space twists, bands tear and colour splits, then the film snaps into place.",
   keys="universe distorted reality tear hook masking hook", avoid="more than once per film",
   sfx=[("braam", "start", 0), ("tear", "start", -4), ("bass-sub-drop-short", "start", -3)])
op("signal_lock", "hook", "hook", """
float s=k;vec2 p=uv;p.y=fract(p.y+s*s*.6*hash1(floor(t*24.)));float n=hash(uv*res+frame);vec3 c=T(p);
c=mix(c,vec3(n),s*.7*step(.4,hash(vec2(floor(uv.y*60.),floor(t*30.)))));return sat(c,1.-.7*s);""", {}, "slam", .6,
   job="Frame 0: a TV signal rolling and full of snow locks on to the picture.",
   keys="tv channel change tvchannelchange signal lock static tv power bad reception", sfx=[("digital-static", "start", 0), ("cinematic-drum-big", "start", -2)])
op("iris_punch", "hook", "hook", """
float s=1.-k;vec2 d=(uv-.5)*vec2(aspect,1.);float r=length(d);float m=smoothstep(s*1.2+.01,s*1.2,r);vec2 q=d/(1.+.6*k);vec3 c=T(.5+q/vec2(aspect,1.));
return mix(c,vec3(0.),1.-m)+vec3(1.)*smoothstep(.02,0.,abs(r-s*1.2))*k;""", {}, "slam", .5,
   job="Frame 0: a bright iris rips open on a zoomed picture: a reveal hook.", keys="iris iris wipe iris punch iris - round aperture", sfx=[("cinematic-slam-big", "start", 0)])


# ================================================================================================= runtime
def compile_source(body, params, overrides=None):
    """Return a full fragment shader. Overrides must be numbers (or number lists for vec3 parameters)."""
    values = {k: v for k, v in params.items()}
    for key, value in (overrides or {}).items():
        key = key.upper()
        if key not in values:
            raise ValueError(f"Unknown parameter {key}; known: {', '.join(values) or 'none'}")
        values[key] = value
    lines = []
    for key, value in values.items():
        if isinstance(value, str):
            value = [float(x) for x in value.split(",")] if "," in value else float(value)
        if isinstance(value, (list, tuple)):
            if len(value) != 3 or not all(math.isfinite(float(x)) for x in value):
                raise ValueError(f"{key} needs three numbers")
            lines.append(f"const vec3 P_{key} = vec3({float(value[0])!r},{float(value[1])!r},{float(value[2])!r});")
        else:
            value = float(value)
            if not math.isfinite(value):
                raise ValueError(f"{key} must be finite")
            lines.append(f"const float P_{key} = {value!r};")
    return HEAD + "\n".join(lines) + "\nvec3 fx(vec2 uv){\n" + body + "\n}\n"


def wrap_main(blend):
    mix = "o=mix(T(uv0),o,clamp(k,0.,1.));" if blend else ""
    return "void main(){vec3 o=fx(uv0);" + mix + "outColor=vec4(clamp(o,0.,1.),1.);}"


class GL:
    """One standalone OpenGL context per process; programs are cached by source."""
    _inst = None

    @classmethod
    def get(cls):
        if cls._inst is None:
            cls._inst = cls()
        return cls._inst

    def __init__(self):
        import moderngl
        import os
        kw = {"backend": "egl"} if sys.platform.startswith("linux") and not os.environ.get("DISPLAY") else {}
        self.ctx = moderngl.create_standalone_context(**kw)
        self.progs = {}
        self.size = None

    def program(self, source):
        key = hashlib.sha1(source.encode()).hexdigest()
        if key not in self.progs:
            prog = self.ctx.program(vertex_shader=VERTEX, fragment_shader=source)
            self.progs[key] = (prog, self.ctx.vertex_array(prog, []))
        return self.progs[key]

    def ensure(self, w, h):
        if self.size == (w, h):
            return
        for name in ("tsrc", "tprev", "tfb", "ta", "tb"):
            if hasattr(self, name):
                getattr(self, name).release()
        mk = lambda: self.ctx.texture((w, h), 3, alignment=1)
        self.tsrc, self.tprev, self.tfb, self.ta, self.tb = mk(), mk(), mk(), mk(), mk()
        for tex in (self.tsrc, self.tprev, self.tfb, self.ta, self.tb):
            tex.repeat_x = tex.repeat_y = False
        self.fa = self.ctx.framebuffer([self.ta])
        self.fb_ = self.ctx.framebuffer([self.tb])
        self.size = (w, h)

    def run(self, layers, img, prev=None, fb=None, u=0.0, t=0.0, frame=0, seed=1.0):
        """layers: list of (source, blend, k). Returns uint8 HxWx3."""
        h, w = img.shape[:2]
        self.ensure(w, h)
        self.tsrc.write(np.ascontiguousarray(img).tobytes())
        self.tprev.write(np.ascontiguousarray(prev if prev is not None else img).tobytes())
        self.tfb.write(np.ascontiguousarray(fb if fb is not None else img).tobytes())
        cur = self.tsrc
        targets = [(self.fa, self.ta), (self.fb_, self.tb)]
        for n, (source, blend, k) in enumerate(layers):
            prog, vao = self.program(source + wrap_main(blend))
            fbo, tex = targets[n % 2]
            if tex is cur:
                fbo, tex = targets[(n + 1) % 2]
            fbo.use()
            cur.use(0); self.tprev.use(1); self.tfb.use(2)
            for name, value in (("src", 0), ("prev", 1), ("fb", 2), ("res", (float(w), float(h))), ("k", float(k)),
                                ("u", float(u)), ("t", float(t)), ("frame", float(frame)), ("seed", float(seed)),
                                ("aspect", w / h)):
                if name in prog:
                    prog[name].value = value
            vao.render(vertices=3)
            cur = tex
        data = (self.fa if cur is self.ta else self.fb_).read(components=3, alignment=1)
        return np.frombuffer(data, np.uint8).reshape(h, w, 3)


def lab_dir():
    import vm_env
    path = vm_env.workbench() / "atlas-lab" / "effects"
    path.mkdir(parents=True, exist_ok=True)
    return path


def inventions():
    """Saved inventions and forged shaders: {id: spec}. Spec has 'stack' (list of [op, params, weight]) or 'glsl'."""
    out = {}
    try:
        folder = lab_dir()
    except Exception:
        return out
    for f in sorted(folder.glob("*.json")):
        try:
            spec = json.loads(f.read_text(encoding="utf-8"))
            out[spec["id"]] = spec
        except (ValueError, KeyError):
            continue
    return out


def layers_for(spec, overrides=None):
    """Turn an operator id, invention or inline stack into (source, blend, weight) layers."""
    if isinstance(spec, str):
        if spec in OPS:
            o = OPS[spec]
            return [(compile_source(o["body"], o["params"], overrides), o["blend"], 1.0)]
        inv = inventions().get(spec)
        if inv is None:
            raise ValueError(f"Unknown atlas operator or invention: {spec}")
        spec = inv
    if "glsl" in spec:
        return [(compile_source(spec["glsl"], spec.get("params", {}), overrides), spec.get("blend", False), 1.0)]
    out = []
    for item in spec["stack"]:
        opid, params, weight = (list(item) + [{}, 1.0])[:3]
        o = OPS[opid]
        out.append((compile_source(o["body"], o["params"], params), o["blend"], float(weight)))
    return out


def spec_of(id_):
    if id_ in OPS:
        return OPS[id_]
    inv = inventions().get(id_)
    if inv is None:
        raise ValueError(f"Unknown atlas operator or invention: {id_}")
    return inv


def needs_feedback(spec):
    if isinstance(spec, str):
        spec = spec_of(spec)
    if "stack" in spec:
        return any(OPS[i[0]]["feedback"] for i in spec["stack"])
    return bool(spec.get("feedback")) or "TF(" in spec.get("glsl", spec.get("body", ""))


def frame(spec, img, k, u=0.5, t=0.0, i=0, ctx=None, overrides=None):
    """Render one frame through an operator, stack or invention (fx_pass contract)."""
    ctx = ctx if ctx is not None else {}
    key = ("_layers", json.dumps(overrides or {}, sort_keys=True))
    if key not in ctx:
        ctx[key] = layers_for(spec, overrides)
    layers = [(src, blend, k * w) for src, blend, w in ctx[key]]
    buf = ctx.get("buf") or []
    prev = buf[-1] if buf else None
    fb = ctx.get("prev_out")
    return GL.get().run(layers, img, prev, fb, u=u, t=t, frame=i, seed=float(ctx.get("seed", 1)))


def register(presets, P):
    """Add every operator and saved invention to fx_pass's PRESETS."""
    def make(spec_id):
        def fn(img, k, u, i, rng, ctx):
            fps = ctx.get("fps", 30.0)
            params = {k_: v for k_, v in ctx.items() if isinstance(k_, str) and k_.isupper()} or ctx.get("op_params") or None
            return frame(spec_id, img, k, u, i / fps, i, ctx, params)
        return fn
    for id_, o in OPS.items():
        presets["ax_" + id_] = dict(P(make(id_), o["family"], o["env"], o["dur"], o["centre"], o["job"], o["avoid"], o["sfx"]),
                                    slot=o["slot"], atlas_op=id_)
    for id_, spec in inventions().items():
        fam = spec.get("family", "distort")
        presets["inv_" + id_] = dict(P(make(id_), fam if fam in ("hook", "glitch", "distort", "camera", "light", "texture", "color", "time", "transition") else "distort",
                                       spec.get("env", "hit"), spec.get("dur", .5), spec.get("centre", "start"), spec.get("job", spec.get("name", id_)),
                                       spec.get("avoid", ""), [tuple(s) for s in spec.get("sfx", [])]), slot=spec.get("slot", "accent"), atlas_op=id_)


# ================================================================================================= media helpers
def probe_frames(source, at, n, size=None):
    """Read n RGB frames starting at `at` seconds (optionally scaled to `size` = (w,h))."""
    import subprocess
    vf = f"scale={size[0]}:{size[1]}:force_original_aspect_ratio=increase,crop={size[0]}:{size[1]}" if size else "null"
    info = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                           "-of", "csv=p=0", str(source)], capture_output=True, text=True, check=True).stdout.strip().split(",")
    w, h = size or (int(info[0]) // 2 * 2, int(info[1]) // 2 * 2)
    if not size:
        vf = f"scale={w}:{h}"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(at), "-i", str(source), "-frames:v", str(n), "-vf", vf,
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    count = len(raw) // (w * h * 3)
    if count == 0:
        raise ValueError(f"No frames at {at}s in {source}")
    return [np.frombuffer(raw[j * w * h * 3:(j + 1) * w * h * 3], np.uint8).reshape(h, w, 3) for j in range(count)]


def synthetic_probe(w=640, h=360, n=12):
    """A colourful moving test picture when no footage is supplied (testsrc2 through FFmpeg)."""
    import subprocess
    raw = subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", f"testsrc2=s={w}x{h}:r=30", "-frames:v", str(n),
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return [np.frombuffer(raw[j * w * h * 3:(j + 1) * w * h * 3], np.uint8).reshape(h, w, 3) for j in range(n)]


def render_sequence(spec, frames, k=1.0, overrides=None, fps=30.0, env="hit"):
    ctx = {"seed": 7}
    out, prev_out = [], None
    envs = {"hit": lambda x: min(1.0, x / 0.08) * (1 - x) ** 1.6, "swell": lambda x: math.sin(math.pi * x),
            "hold": lambda x: 1.0 if x < .92 else (1 - x) / .08, "slam": lambda x: (1 - x) ** 1.4, "flat": lambda x: 1.0}
    for i, img in enumerate(frames):
        uu = i / max(1, len(frames) - 1)
        ctx["buf"] = frames[max(0, i - 8):i]
        ctx["prev_out"] = prev_out
        res = frame(spec, img, k * envs[env](uu), uu, i / fps, i, ctx, overrides)
        out.append(res)
        prev_out = res
    return out


def metrics(src, out):
    """Numbers for the inventor and forge: how much it changes the picture, stays readable, flickers, clips."""
    a = np.stack(src).astype(np.float32) / 255
    b = np.stack(out).astype(np.float32) / 255
    change = float(np.mean(np.abs(a - b)))
    gray = lambda x: x @ np.array([.2126, .7152, .0722], np.float32)
    ga, gb = gray(a), gray(b)
    def edges(g):
        return np.abs(np.diff(g, axis=1))[:, :, :-1] + np.abs(np.diff(g, axis=2))[:, :-1, :]
    ea, eb = edges(ga), edges(gb)
    corr = float(np.corrcoef(ea.ravel()[::7], eb.ravel()[::7])[0, 1]) if ea.std() > 1e-6 and eb.std() > 1e-6 else 0.0
    flicker = float(np.mean(np.abs(np.diff(gb.mean(axis=(1, 2)))))) if len(out) > 1 else 0.0
    clipped = float(np.mean((gb < 0.01) | (gb > 0.99)))
    colour = float(np.mean(b.std(axis=3)))
    return {"change": round(change, 4), "structure": round(corr, 4), "flicker": round(flicker, 4),
            "clipped": round(clipped, 4), "colourfulness": round(colour, 4)}


def contact_sheet(tiles, labels, dest, cols=6, tile_w=320):
    from PIL import Image, ImageDraw
    th = int(tile_w * tiles[0].shape[0] / tiles[0].shape[1])
    rows = math.ceil(len(tiles) / cols)
    sheet = Image.new("RGB", (cols * tile_w, rows * (th + 22)), (14, 14, 16))
    draw = ImageDraw.Draw(sheet)
    for n, (img, label) in enumerate(zip(tiles, labels)):
        x, y = (n % cols) * tile_w, (n // cols) * (th + 22)
        sheet.paste(Image.fromarray(img).resize((tile_w, th)), (x, y))
        draw.text((x + 4, y + th + 4), label[:44], fill=(235, 235, 235))
    dest = Path(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(dest, quality=88)
    return dest


def write_video(frames, dest, fps=30):
    import subprocess
    h, w = frames[0].shape[:2]
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(fps),
                          "-i", "-", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", str(dest)], stdin=subprocess.PIPE)
    for f in frames:
        p.stdin.write(np.ascontiguousarray(f).tobytes())
    p.stdin.close()
    if p.wait():
        raise RuntimeError("FFmpeg failed writing " + str(dest))
    return dest


# ================================================================================================= CLI
def describe(id_):
    o = spec_of(id_)
    return {"id": id_, "preset": ("ax_" if id_ in OPS else "inv_") + id_, "family": o.get("family"), "slot": o.get("slot"),
            "job": o.get("job"), "params": o.get("params", {}), "envelope": o.get("env"), "duration": o.get("dur"),
            "stack": o.get("stack"), "sounds": o.get("sfx", [])}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    ls = sp.add_parser("list"); ls.add_argument("--slot"); ls.add_argument("--family")
    sp.add_parser("show").add_argument("id")
    g = sp.add_parser("gallery", help="contact sheet of every operator on one frame")
    g.add_argument("--input"); g.add_argument("--at", type=float, default=1.0); g.add_argument("-o", required=True)
    g.add_argument("--only", help="comma list of operator ids"); g.add_argument("--k", type=float, default=1.0)
    r = sp.add_parser("render", help="apply one operator/invention over a whole clip (or a window of it)")
    r.add_argument("id"); r.add_argument("input"); r.add_argument("-o", required=True)
    r.add_argument("--start", type=float, default=0.0); r.add_argument("--dur", type=float)
    r.add_argument("--amount", type=float, default=1.0); r.add_argument("--env", default=None)
    r.add_argument("--param", action="append", default=[], help="NAME=value (vec3: NAME=r,g,b)")
    sp.add_parser("selftest", help="compile every operator and render one frame each")
    a = ap.parse_args(argv)
    if a.cmd == "list":
        rows = [describe(i) for i in [*OPS, *inventions()]]
        rows = [r for r in rows if (not a.slot or r["slot"] == a.slot) and (not a.family or r["family"] == a.family)]
        for row in rows:
            print(f"{row['preset']:24s} {row['slot'] or '':8s} {row['job']}")
        print(f"{len(rows)} operators")
    elif a.cmd == "show":
        print(json.dumps(describe(a.id), indent=1, ensure_ascii=False))
    elif a.cmd == "selftest":
        frames = synthetic_probe(320, 180, 3)
        bad = []
        for id_ in OPS:
            try:
                out = render_sequence(id_, frames, 1.0, env="flat")
                if not np.isfinite(out[-1].astype(np.float32)).all():
                    bad.append((id_, "non-finite"))
            except Exception as e:  # noqa: BLE001 - report every failing shader
                bad.append((id_, str(e).splitlines()[0][:300] if str(e) else type(e).__name__))
        print(json.dumps({"operators": len(OPS), "failed": bad}, indent=1))
        sys.exit(1 if bad else 0)
    elif a.cmd == "gallery":
        frames = probe_frames(a.input, a.at, 6, (480, 270)) if a.input else synthetic_probe(480, 270, 6)
        ids = a.only.split(",") if a.only else [*OPS, *inventions()]
        tiles, labels = [frames[-1]], ["(source)"]
        for id_ in ids:
            out = render_sequence(id_, frames, a.k, env="flat")
            tiles.append(out[-1]); labels.append(id_)
        print(contact_sheet(tiles, labels, a.o))
    elif a.cmd == "render":
        import subprocess
        spec = spec_of(a.id)
        params = {}
        for p in a.param:
            key, _, value = p.partition("=")
            params[key] = value
        info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=r_frame_rate",
                                          "-select_streams", "v:0", "-of", "json", a.input], capture_output=True, text=True).stdout)
        num, den = (int(x) for x in info["streams"][0]["r_frame_rate"].split("/"))
        fps = num / den
        dur = a.dur or float(info["format"]["duration"]) - a.start
        frames = probe_frames(a.input, a.start, max(2, int(round(dur * fps))))
        out = render_sequence(a.id, frames, a.amount, params or None, fps, a.env or spec.get("env", "hit"))
        print(write_video(out, a.o, fps))


if __name__ == "__main__":
    main()
