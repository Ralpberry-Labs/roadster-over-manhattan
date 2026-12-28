# Run in Blender. Model in millimetres, +Z forwards and +Y up.
import bpy,struct,gzip,random
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from pathlib import Path
from math import *
root=Path('data/mh/makehuman/data')
V=[];groups={}
for line in (root/'3dobjs/base.obj').read_text().splitlines():
 a=line.split()
 if not a: continue
 if a[0]=='v':V.append([float(x)*100 for x in a[1:]])
 if a[0]=='g':F=groups.setdefault(a[1],[])
 if a[0]=='f':F.append(tuple(int(x.split('/')[0])-1 for x in a[1:]))
def delta(v,name,w=1):
 for line in (root/('targets/'+name+'.target')).read_text().splitlines():
  a=line.split()
  if a and a[0].isdigit():
   for i in range(3):v[int(a[0])][i]+=float(a[1+i])*100*w
def start(k):
 p=[v[:] for v in V]
 for n,w in [('asian',.85 if not k else .04),('caucasian',.15 if not k else .96)]:delta(p,'macrodetails/'+n+'-female-young',w)
 delta(p,'macrodetails/universal-female-young-averagemuscle-averageweight')
 return p
def center(p,g):
 ids={i for f in groups[g] for i in f}
 return [sum(p[i][a] for i in ids)/len(ids) for a in range(3)]

if not bpy.app.background:
 raise RuntimeError("Run in a fresh background Blender process")
Path('dist').mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
blob=bytearray()
sat=lambda x:min(1,max(0,x))
def mix(c,d,w):return [a+(b-a)*sat(w) for a,b in zip(c,d)]
def bell(x,y,a,b):return exp(-.5*((x/a)**2+(y/b)**2))
zero=(0,0,0)
def obj(n,p,f):
 m=bpy.data.meshes.new(n);m.from_pydata(p,[],f);m.update()
 b=bpy.data.objects.new(n,m);bpy.context.collection.objects.link(b)
 return b
def blender(x,y,z):return x*.001,-z*.001,y*.001
for k in range(2):
 random.seed(818+k)
 p=start(k)
 for n,a,b in [('chin/chin-width-decr',.3,.5),('head/head-oval',.22,.16),('nose/nose-base-up',.08,-.08),('nose/nose-scale-horiz-decr',.29,.16),('nose/nose-scale-depth-incr',.16,-.07),('mouth/mouth-scale-horiz-incr',.4,.23),('mouth/mouth-upperlip-height-incr',.04,.24),('mouth/mouth-angles-up',.34,.07),('chin/chin-triangle',.15,.27)]:
  delta(p,n,[a,b][k])
 for side in 'lr':
  for n,a,b in [('eyes/*-eye-scale-incr',.19,.12),('cheek/*-cheek-bones-incr',.19,.15),('eyes/*-eye-corner2-up',.17,.08)]:
   delta(p,n.replace('*',side),[a,b][k])
 for side in ['left','right']:
  delta(p,'expression/units/'+['asian','caucasian'][k]+'/eye-'+side+'-slit',.14 if k else .17)
 o=center(p,'joint-l-eye');sx=30.9/o[0];sz=1 if not k else .98
 def place(x,y,z):
  y-=o[1];z=(z-o[2])*sz+61
  x*=1+(sx-1)*bell(abs(x)-29,y,18,17)
  if z>51:
   # Localized soft-tissue folds, with slight asymmetry.
   ax=abs(x)
   front=sat((z-51)/18)
   y+=front*(.65*sin(.067*x)*bell(ax-27,y,24,16)+.74*sin(x*.057)*bell(ax-21,y+60,16,10))
   z+=front*(.64*bell(ax-34,y+19,15,7)-.47*bell(ax-29,y+10,11,2)
       -.68*bell(ax-16+.41*(y+42),y+51,1.85,13)
       +.82*bell(ax-4,y+50,2.2,6.3)-.55*bell(x,y+50,2,6)
       -.56*bell(ax-31,y-8.6,9.5,1.2)+.55*bell(ax-26,y-16,17,5))
   # Lower orbital pads and the hollow beside the tear duct.
   y+=front*(.48*bell(ax-28,y-4,9,2.8)-.45*bell(ax-34,y+4,8,2.7))
   z+=front*(.92*bell(ax-33,y+7,13,3.1)-.83*bell(ax-23,y+11,7,2.1)
       +1.15*bell(ax-37,y+24,17,11)-.72*bell(ax-16,y+36,2.1,5)
       -.61*bell(ax-25,y+61,2.2,3.4)+.77*bell(ax-17,y+65,7,4))
   # Subtle lip seal and a lifted cheek pad, each with its own falloff.
   w=abs(x)/24
   mid=(-62.4 if not k else -60.5)+w*w*(3.2 if not k else 1.2)
   y-=.98*tanh((y-mid)*1.3)*bell(x,y-mid,18,5.5)
   y-=bell(x,y+32,12,12)*(2.6 if not k else 5.2)
   z+=bell(abs(x)-38,y+19,13,12)*(2.1 if not k else 1.2)
   z-=bell(x,y+29,12,15)*(2.3 if not k else 6.8)
   x*=1+(.073 if not k else .003)*bell(abs(x)-47,y+40,24,21)
  # Jaw, malar width, nasal base and mouth commissures in eye-relative mm.
  ax=abs(x)
  front=sat((z-29)/34)
  x*=1+front*((.038 if k else .096)*bell(ax-48,y+59,19,23)
       +(.064 if k else .033)*bell(ax-18,y+61,14,10))
  y+=front*((.8 if k else .68)*bell(ax-24,y+60,7,7)
       +(.38 if k else 1.1)*bell(x,y+94,22,12))
  z+=front*(2.3*bell(x,y+77,16,5.8)-.86*bell(x,y+70,15,3.8)
       -.85*bell(ax-10,y+39,4,5)+1.45*bell(ax-9,y+45,5,3.1)+2.4*bell(ax-25,y-9,11,4))
  if z>48:
   # Round the lower lip into the chin, and blend the nose wings into the cheek.
   z+=front*(1.7*bell(x,y+76,13,4)-1.15*bell(x,y+70,14,4)
      +1.65*bell(ax-12,y+43,6,4)+1.25*bell(ax-19,y-6,7,5))
   y+=front*(.78*bell(ax-6,y+54,4,3.3)-.56*bell(x,y+55,2.1,3))
   if k:
    y-=1.5*bell(x,y+97,27,11)
    z+=1.4*bell(ax-37,y+18,13,11)
  if y<-109:
   seam=sat((-y-112)/29)
   x*=1-.25*seam
   z-=seam**2*24
   y-=11*seam
  if y<-107:
   f=sat((-y-107)/59)
   z+=(5 if not k else 10)*f
   x*=1-.16*f
  return (x,y,z)
 # Evaluate expression targets on the same subdivision cage as the neutral pose.
 faces=[f for f in groups['body'] if all(p[i][1]>o[1]-143 for i in f)]
 ids=sorted({i for f in faces for i in f});remap={i:j for j,i in enumerate(ids)}
 cage=obj('Cage',[place(*p[i]) for i in ids],[[remap[i] for i in f] for f in faces])
 names=['Blink','Smile','Brow lift','Jaw open']
 for name,units in zip(names,[['eye-left-closure','eye-right-closure'],['mouth-corner-puller'],['eyebrows-left-up','eyebrows-right-up'],['mouth-open']]):
  d=[[0.,0.,0.] for _ in p]
  for u in units:delta(d,'expression/units/'+['asian','caucasian'][k]+'/'+u)
  attr=cage.data.attributes.new(name,'FLOAT_VECTOR','POINT')
  for j,i in enumerate(ids):
   q=place(*(a+b for a,b in zip(p[i],d[i])))
   attr.data[j].vector=Vector(q)-cage.data.vertices[j].co
 mod=cage.modifiers.new('Subdivide','SUBSURF');mod.levels=3
 bpy.context.view_layer.objects.active=cage;bpy.ops.object.modifier_apply(modifier=mod.name)
 m=cage.data
 pts=[tuple(v.co) for v in m.vertices];faces=[tuple(f.vertices) for f in m.polygons]
 tree=BVHTree.FromPolygons(pts,faces)
 def surface(x,y):
  hit,_,i,_=tree.ray_cast((x,y,150),(0,0,-1))
  if hit is None:return 45,[zero]*4
  j=min(faces[i],key=lambda j:(Vector(pts[j])-hit).length)
  return hit.z,keys[j]
 keys=[[tuple(m.attributes[n].data[j].vector) for n in names] for j in range(len(pts))]
 # Short-range occlusion with a deterministic hemisphere over the subdivided surface.
 ao=[]
 directions=[]
 for j in range(38):
  h=(j+.5)/19-1
  directions.append(Vector((sqrt(1-h*h)*cos(j*2.4),h,sqrt(1-h*h)*sin(j*2.4))))
 for vertex in m.vertices:
  normal=vertex.normal;startPos=vertex.co+normal*.24;total=0.;blocked=0.
  for ray in directions:
   w=normal.dot(ray)
   if w<=0:continue
   distance=tree.ray_cast(startPos,ray,26.)[3]
   total+=w
   if distance is not None:blocked+=w*(1-distance/26.)**1.5
  ao.append(max(.18,1.-blocked/max(.01,total)))
 bpy.data.objects.remove(cage,do_unlink=True)
 skin=[.53,.296,.186] if not k else [.58,.328,.235]
 lip=[.396,.083,.067] if not k else [.438,.137,.125]
 cols=[];types=[];fibres={}
 # Optional local references. Transfer pigment variation only to bare skin.
 # Leave the eyes, brows, lip contours, nostrils and lighting to the mesh.
 ref=Path('likeness')/f'ref{k}.png'
 if ref.exists():
  img=bpy.data.images.load(str(ref.resolve()))
  W,H=img.size
  pixels=img.pixels[:]
  bpy.data.images.remove(img)
  def sample(u,v):
   i=4*(int(u)+(H-1-int(v))*W)
   return pixels[i:i+3]
 for x,y,z in pts:
  ax=abs(x);c=skin
  if z>45:
   eye=bell(ax-31,y,16,8)
   c=mix(skin,[.27,.104,.078],eye*.38)
   rim=sat(1-((ax-31)/14.5)**2)
   c=mix(c,[.055,.026,.019],.88*bell(ax-32,y-4.3*rim**.61-(ax-31)*.089,10.5,.85))
   c=mix(c,[.206,.08,.052],.43*bell(ax-33,y-8.2*rim**.6,12,1.3))
   c=mix(c,[.33,.154,.117],.24*bell(ax-20+.4*(y+51),y+51,1.6,11))
   if k:
    c=mix(c,[.038,.017,.014],.84*bell(ax-42,y-(2.1+.27*(ax-43)),5.1,1))
    c=mix(c,[.21,.104,.083],.25*bell(ax-34,y-6,13,3))
   arch=sat((ax-11)/39)
   browY=(14 if not k else 15)+(4.1 if not k else 6.5)*sin(arch*2.72)-2*arch
   c=mix(c,[.061,.029,.016],bell(ax-31,y-browY,14,2.5)*.82)
   c=mix(c,[.26,.126,.102],bell(ax-31,y+6,14,2.2)*.21)
   c=mix(c,[.65,.187,.137],.16*bell(ax-41,y+25,16,12))
   c=mix(c,[.15,.041,.026],.49*bell(ax-9,y+(42 if not k else 40),3,1.5))
   c=mix(c,[.63,.25,.17],.26*bell(x,y+31,12,10))
   # Fine lash roots, tear duct and cheek flush in linear colour.
   c=mix(c,[.12,.042,.032],bell(ax-32,y-5.2*rim-.6,12,1.45)*.55)
   c=mix(c,[.46,.136,.12],bell(ax-17,y+1.4,2.7,1.2)*.72)
   c=mix(c,[.57,.169,.123],bell(ax-42,y+21,15,13)*.10)
   c=mix(c,[.31,.157,.118],bell(ax-28,y+9,12,2.5)*.17)
   # Contour the vermilion border around the modelled lip rolls.
   w=ax/(26.4 if not k else 26);mid=(-62.4 if not k else -60.5)+w*w*(3.2 if not k else 1.2)
   h=((7.7 if k else 6.8)+1.65*exp(-((ax-5)/3.5)**2) if y>mid else (9.1 if k else 7.9))*max(0,1-w*w)**.67
   c=mix(c,lip,sat((h-abs(y-mid)+.85)*.66)*sat((1.02-w)*8))
   if w<1 and abs(y-mid)<1.:c=mix(c,[.051,.005,.006],.6)
   if w<.86 and abs(y-mid)<8 and z<74:c=[.072,.008,.009]
   # Fade pigment from cutaneous lip into the vermilion and emphasize
   # the two high points of the upper lip instead of a horizontal stripe.
   if w<1.05 and z>77:
    peak=1.5*bell(ax-5,y-mid-7,3.5,3.5)
    edge=(h+peak-abs(y-mid))
    pigment=mix(lip,[.56,.20,.16],.24*bell(x,y-mid+4,12,3))
    c=mix(c,pigment,.88*sat((edge+1.65)*.36))
    c=mix(c,[.13,.025,.016],.68*bell(x,y-mid,26,.58))
    c=mix(c,skin,.4*sat((-edge-1)*.5)*bell(x,y-mid,25,10))
   if ref.exists() and ax<59 and -95<y<52:
    u,v=(335+1.325*x+3*sat(-y/42),210-1.34*y-.067*x) if k else (501+1.65*x,211-1.64*y-.017*x)
    strength=sat((59-ax)/12)*sat((z-52)/17)*sat((52-y)/12)*sat((y+95)/10)
    for dx,dy,rx,ry in [(ax-31,y,20,9),(ax-31,y-18,23,7),(x,y+62,31,13),(x,y+39,18,8)]:
     strength*=sat(((dx/rx)**2+(dy/ry)**2-1)*1.8)
    if strength:
     pix=sample(u,v)
     near=[sample(u+du,v+dv) for du,dv in [(6,0),(-6,0),(0,-6),(0,6)]]
     avg=[sum(vals)*.25 for vals in zip(*near)]
     strength*=sat((pix[0]-.46)*5)
     c=[b*(1+strength*max(-.22,min(.22,(a-m)*2.65+(m-r)*.67))) for a,m,b,r in zip(pix,avg,c,(.87,.67,.56))]
  cols.append(c);types.append(0)
 def add(xyz,c,t,d=None):
  if t==1:
   # Keep the crown round even where several locks cross above the part.
   x,y,z=xyz
   if y>40:
    y=min(y,122-.0049*x*x-.0037*(z+2)**2+1.45*sin(x*.15+z*.08))
   if k:
    if y>0 and z>50:
     x*=1-.10*bell(abs(x)-45,y-48,22,20)
    if y<30:
     tuck=sat((30-y)/43)*sat((abs(x)-50)/21)
     z-=tuck*(33+21*sat(-y/174))
    if y>0:
     c=[value*(.6+.4*sat(abs(x)/66)) for value in c]
   else:
    x=-x
    if x>45 and y<0:
     z-=49*sat(-y/83)
     x+=sin(y*.06+z*.03)*10*sat(-y/76)
    if x<-52:
     x+=sin(y*.056+z*.035)*8*sat(-y/95)
   xyz=x,y,z
  pts.append(xyz);cols.append(c);types.append(t);keys.append(d or [zero]*4)
 def grid(nx,ny,fn):
  start=len(pts)
  for j in range(ny+1):
   for i in range(nx+1):
    fn(i/nx,j/ny)
    if types[-1]==1:
     idx=len(pts)-1
     if j:
      tangent=Vector(pts[idx])-Vector(pts[idx-nx-1])
      fibres[idx]=(*tangent.normalized(),i/nx,j/ny)
      if j==1:fibres[idx-nx-1]=(*tangent.normalized(),i/nx,0.)
    if i*j:
     a=len(pts)-1;faces.append((a-nx-2,a-nx-1,a,a-1))
 def sphere(x,y,z,r,s,b,c,t,n):
  def vertex(u,v):
   a=2*pi*u;l=pi*(v-.5);dx=sin(a)*cos(l);dy=sin(l);dz=cos(a)*cos(l)
   color=c
   if t==3 and dz>.9:
    color=[.022,.011,.006] if not k else [.064,.16,.22]
    if dz>.987:color=[.003]*3
   add((x+dx*r,y+dy*s,z+dz*b),color,t)
  grid(n,n//2,vertex)
 for side in (-1,1):
  sphere(side*30.9,0,61,15.5,14.8,15.35,[.75,.72,.69],3,68)
  # Fit each post to the lobe, with a short articulated drop below it.
  studX=74 if k else 72
  studZ,_=surface(side*studX,-37)
  for j in range(9):
   dropZ=studZ+1.3+min(3,j)*.73
   radius=1.18 if j%2 else 2.05
   sphere(side*(studX+sin(.8*j)),-37-j*4.3,dropZ,radius,2.6,radius,[.9,.79,.49] if not k else [.87,.93,1],2,14)
   if k and j>1:
    for l in (-1,1):
     spread=5*sin(pi*(j-1)/8)
     sphere(side*(studX+l*spread),-36-j*4.3,dropZ,1.4,2.2,1.4,[.93,.98,1],2,12)
  # Bent brow hairs follow skin and inherit its exact expression deltas.
  for i in range(178):
   t=i/178;off=sin(i*2.4)*.86;base=11+38*t
   def brow(u,v):
    ax=base+v*(2+4*t)
    y=(14 if not k else 15)+(4.1 if not k else 6.5)*sin(t*2.72)-2*t+off*2.48*(1-t**4)+v*(3-5*t)+(.5-u)*.53*(1-v)
    z,d=surface(side*ax,y)
    add((side*ax,y,z+.94),[.067,.027,.018] if not k else [.101,.048,.027],4,d)
   grid(1,5,brow)
  for top in range(2):
   for i in range(74):
    f=i/74;ax=18+26*f
    y=(4.65 if top else -5.1)*sin(pi*f)**.74+2.5*(f-.5)
    z,d=surface(side*ax,y)
    z=max(z,61+sqrt(max(0,15.6**2-(ax-31)**2-y*y)))
    length=random.uniform(.72,1.2)*((1.34 if k else 1.12) if top else .54)
    if top:
     d=list(d)
     d[0]=(d[0][0],-8.6*sin(pi*f)**.65,d[0][2])
    def lash(u,v):
     add((side*(ax+v*length*(f*5-1)+(.5-u)*.55*(1-v)),y+(1 if top else -1)*v*v*length*3.3,z+.25+v*length*5),[.011,.004,.003],4,d)
    grid(1,5,lash)
 print('skin',len(pts),o,'ranges',[(min(v[i] for v in pts),max(v[i] for v in pts)) for i in range(3)],flush=True)
 # Layered ribbons with scalp parting, wisps, varied roots and length.
 def bez(a,b,c,d,t):
  return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
 hair=[.021,.009,.004] if not k else [.39,.224,.095]
 for side in (-1,1):
  for j in range(460):
   base=j<90
   f=(j+.5)/90 if base else random.random()
   width=2.85/90*.76 if base else random.uniform(.00055,.0043)
   phase=random.random()*2*pi;depth=random.uniform(0,5) if base else random.uniform(6,14)
   length=random.uniform(184,251) if not k else random.uniform(180,242)
   length*=1-.13*exp(-f*12)
   if not k and side==1 and f<.28:length+=78
   tint=random.uniform(.55,1.28) if base else random.uniform(.58,1.73)
   def strand(u,v):
    a=.71+f*2.48+width*(2*u-1)*(1-.97*v**9)
    t=min(1,v/.49);d=max(0,(v-.49)/.51)
    r=82+depth
    part=8 if k else -23
    y0=108+depth-44*exp(-f*9)-33*f*f
    z0=83-176*f
    xx=side*r*sin(a)
    zz=-3+(102+depth)*cos(a)
    x=bez(part*(1-f),part+xx*.58,xx*1.06,xx,t)
    y=bez(y0,y0+22,65,-6,t)
    z=bez(z0,z0+24*cos(a),zz*1.1,zz,t)
    wave=sin(17*f+.28*sin(phase)+d*(14 if k else 9))*d**.68
    if k:
     x+=side*(13*sin(t*pi*.74)*exp(-6*f)+d*18)
     z-=70*exp(-4*f)*t*t
    x+=side*(d*(43 if k else 30)*sin(a)+wave*(19 if k else 14))
    y-=d*length
    front=not k and side==1 and f<.24
    z+=d*(83 if front else -176 if f<.36 else -94)+wave*15
    if a<1.18:x+=side*11*sin(t*pi*.5)+side*17*d
    add((x,y,z),[b*tint*(.10+.9*sat((v-.37)*1.8) if k else .78+.22*v) for b in hair],1)
   grid(1,31,strand)
 # Contiguous underlayer and overlapping forelocks break up the part.
 def cap(u,v):
  a=pi*(2*u-1);b=(1-v)*((.77 if k else .89)+.62*(1-cos(a))+.10*abs(sin(a)))
  add((85*sin(a)*sin(b),5+107*cos(b),-6+105*cos(a)*sin(b)),[q*.49 for q in hair],1)
 grid(60,18,cap)
 for side in [-1,1]:
  for j in range(168):
   f=j/168;dep=random.uniform(0,8);w=.009 if j%3 else .0018
   tint=random.uniform(.39,1.64)*(.76+.32*sin(27*f))
   def sweep(u,v):
    t=f+(u-.5)*2*w*(1-v**6)
    a=(6 if k else -23)+2.6*sin(28*t)+1.2*sin(t*247)
    x=bez(a,a+side*(31+24*t),side*(67+25*t),side*(84+8*t),v)
    y=bez(58+53*t+sin(35*t)*3+sin(227*t)*1.6,71+57*t,31+70*t,-99-71*t+9*sin(t*19)+17*sin(t*59),v)
    z=bez(80-47*t+dep,116-28*t+dep,76+12*t,26+sin(t*5)*19,v)
    x+=side*(4*sin(v*10+t*4)+5*sin(v*14+f*9))*v
    z+=sin(13*t+v*7)*v*7
    x+=4*sin(12*v+7*t)*v
    if k:
     # Tuck front sections behind the ears into a half-up knot.
     x+=side*(12*sin(pi*v)-2*v)
     y=bez(59+49*t,74+37*t,22+42*t,-32+52*t,v)
     x-=side*39*v*v
     z-=24*v
     z-=v**2*63
     if f<.13:
      x+=side*9*sin(13*v+7*t)*v
      y-=v*v*(143+31*sin(t*55))
      z-=v*v*38
    elif side==1:
     x+=side*(10*sin(v*12+t*7)+12)*v
     y-=v**3*(142+39*sin(f*34))
     x+=side*(9*sin(pi*v)+12*sin(20*v+t*6)*v*v)
     z+=v*v*(55+17*sin(11*v+7*t))-18*sin(pi*v)
    else:
     x+=side*(12*sin(v*10+t*6)+21)*v
     z-=v*v*146
    add((x,y,z),[q*tint*(.10+.9*sat((v-.37)*1.8) if k else 1) for q in hair],1)
   grid(1,26,sweep)
 # Fine, grouped wavy locks over the lower layers. Each group has
 # its own curl radius, direction and taper, with a shared centreline.
 for side in (-1,1):
  for lock in range(14):
   ph=random.uniform(-pi,pi)
   a=random.random()
   radius=random.uniform(7,15)
   height=random.uniform(156,270)
   front=not k and side==1
   if front:height+=59
   for j in range(22):
    spread=random.uniform(-7,7)
    shade=random.uniform(.55,1.8)
    reach=height+random.uniform(-24,24)
    def curl(u,v):
     wave=ph+v*(14 if k else 10)+.025*spread
     x=side*(68+21*a+spread+v*(24+20*a)+sin(wave)*radius*(.37+v))
     y=26+spread-v*reach
     z=bez(44-66*a,68-68*a,133 if front else -65,136 if front else -162,v)
     z+=cos(wave)*radius+spread
     x+=(u-.5)*(1-v**3)*(.53 if j>4 else 2.1)
     add((x,y,z),[q*shade*(.45+.65*v) for q in hair],1)
    grid(1,28,curl)
 # Loose flyaways swept across the temples and over the shoulder.
 for j in range(345):
  side=(-1,1)[j%2];ph=random.random()*pi*2;f=random.random()
  tip=-(100+167*f);w=random.uniform(.13,.52)
  def fly(u,v):
   x=bez(4 if k else -21,side*(44+23*f),side*(55+32*f),side*(99+23*f),v)
   x+=sin(v*12+ph)*16*v+(u-.5)*w
   y=bez(70+31*f,82+34*f,32,tip,v)
   z=bez(79-14*f,132-33*f,87-49*f,94 if side==1 and not k else -90,v)
   add((x,y,z),[q*(1.08+.33*cos(ph)) for q in hair],1)
  grid(1,16,fly)
 # Uneven fine strands over the hairline, combed into the main locks.
 for side in [-1,1]:
  for j in range(257):
   a=random.uniform(0,1);ph=random.random()*6.28
   shift=random.uniform(-6,6)
   shade=random.uniform(.47,1.55)
   end=random.uniform(-187,-61)
   def fringe(u,v):
    part=(6 if k else -21)+shift
    x=bez(part,part+side*(27+8*a),side*(56+21*a),side*(83+25*a),v)
    y=bez(53+27*a,59+39*a,14+33*a,end,v)
    z=bez(79-10*a,115,93-4*a,78 if side==1 and not k else 23,v)
    x+=(u-.5)*(.35-.26*v)+sin(9*v+ph)*(2+5*v)
    y+=sin(12*v+ph)*3.3
    z+=sin(14*v+ph)*(2+4*v)
    if k:
     x+=side*(15*sin(pi*v)+9*v*sin(v*11+ph*.3))
     z-=148*v*v
    elif side==1:
     z+=35*v*v-14*sin(v*pi)
     y-=134*v**3
     x+=side*21*sin(pi*v)
     x+=side*14*v*sin(14*v+a*6)
    else:
     z-=98*v*v
    add((x,y,z),[q*shade*(.18+.8*v if k else 1) for q in hair],1)
   grid(1,20,fringe)
 # Face-framing strands turn at the temple. The part is irregular
 # at the roots. Tips are progressively finer where they meet the ears.
 for side in (-1,1):
  for j in range(140):
   seed=random.random()
   rootX=(6 if k else -21)+random.uniform(-5,5)
   rootY=random.uniform(53,78)
   ph=seed*7
   tip=-random.uniform(66,160)
   shade=random.uniform(.36,1.38)
   def wisp(u,v):
    x=bez(rootX,rootX+side*(34+19*seed),side*80,side*(93+25*seed),v)
    x+=side*(sin(v*8+ph)*4+7*sin(18*v+ph)*v)*v+(u-.5)*(.65-.51*v)
    y=bez(rootY,64+seed*28,5+seed*16,tip,v)+2*sin(ph+13*v)
    z=bez(81-12*seed,109,52,(-51 if k or side<0 else 76),v)
    z+=5*sin(ph+v*15)
    add((x,y,z),[q*shade*(.24+.92*v if k else 1) for q in hair],1)
   grid(1,24,wisp)
 # Crossing strands at the hairline, tapered at both ends.
 for side in (-1,1):
  for j in range(160):
   f=random.random()
   partRoot=(6 if k else -20)+random.uniform(-6,6)
   drift=random.uniform(-4,4)
   shade=random.uniform(.3,1.4)
   def parting(u,v):
    x=bez(partRoot,partRoot+side*(15+15*f),side*(46+19*f),side*(76+8*f),v)
    y=bez(51+f*20,54+f*24,39+f*16,-5+drift*3,v)+drift
    z=bez(83-f*7,100,88,35+drift,v)
    x+=side*2*sin(9*v+drift)+(.5-u)*.95*(.11+sin(pi*v))
    add((x,y,z),[q*shade*(.21+.46*v if k else 1) for q in hair],1)
   grid(1,18,parting)
 # Tapered baby hairs on the temples, with roots fitted to the subdivided forehead.
 for side in [-1,1]:
  for j in range(100):
   f=random.random()
   ax=22+37*f
   y=56-35*f+(3 if k else -7*side)+random.uniform(-6,6)
   z,_=surface(ax*side,y)
   if z<38:continue
   tint=random.uniform(.63,1.42)
   def baby(u,v):
    add((side*(ax+13*v+(.5-u)*.31*v),y+14*v-5*sin(pi*v),z+.3+10*sin(v*pi)+3*v),[tint*b for b in hair],1)
   grid(1,7,baby)
 n='Passenger '+str(k+3)
 assert len(pts)<2**32,len(pts)
 b=obj(n,[blender(*v) for v in pts],faces);m=b.data;b.location.x=(k-.5)*.37
 for f in m.polygons:f.use_smooth=True
 attr=m.color_attributes.new(name='Skin',type='FLOAT_COLOR',domain='POINT')
 attr.data.foreach_set('color',[u for c in cols for u in (*c,1)])
 m.color_attributes.active_color=attr
 mat=bpy.data.materials.new(n+' • complexion');mat.use_nodes=True
 att=mat.node_tree.nodes.new('ShaderNodeVertexColor');att.layer_name='Skin'
 mat.node_tree.links.new(att.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 m.materials.append(mat)
 b.shape_key_add(name='Basis')
 for j,name in enumerate(names):
  key=b.shape_key_add(name=name)
  for i,d in enumerate(keys):key.data[i].co+=Vector(blender(*d[j]))
 wind=b.shape_key_add(name='Wind')
 for i,(x,y,z) in enumerate(pts):
  if types[i]==1:wind.data[i].co.y+=.041*sat(-y/225)**2
 for j,label in enumerate(['Skin','Hair','Jewelry','Eyes','Brows and lashes']):
  b.vertex_groups.new(name=label).add([i for i,t in enumerate(types) if t==j],1,'REPLACE')
 m.calc_loop_triangles()
 blob.extend(struct.pack('<II',len(pts),3*len(m.loop_triangles)))
 for i,v in enumerate(m.vertices):
  x,y,z=pts[i];nx,nz,ny=v.normal
  packed=[max(-127,min(127,round(t*6))) for d in keys[i] for t in d]
  if types[i]==1:
   packed[:5]=[round(t*127) for t in fibres[i]]
  blob.extend(struct.pack('<hhhbbbBBBB12bB' ,round(x*50),round(y*50),round(z*50),round(127*nx),round(127*ny),round(-127*nz),*[round(255*sqrt(sat(c))) for c in cols[i]],types[i],*packed,round(255*ao[i]) if i<len(ao) else 255))
 for f in m.loop_triangles:blob.extend(struct.pack('<3I',*f.vertices))
 print(n,len(pts),len(m.loop_triangles))
Path('dist/rig.bin').write_bytes(gzip.compress(blob,compresslevel=3))
out=Path.cwd()/'dist'
bpy.ops.export_scene.gltf(filepath=str(out/'Atelier.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_morph=True)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  s=area.spaces.active;s.shading.color_type='VERTEX';s.shading.show_backface_culling=False;s.region_3d.view_distance=.66;s.region_3d.view_rotation=(.707107,.707107,0,0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Atelier.blend'),compress=True)
