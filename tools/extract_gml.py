# CityGML (NYC DoITT 3D Building Model) -> per-building list of roof polygons, feet, EPSG:2263
import subprocess,sys,re,pickle,time
zp,name,out=sys.argv[1:4];t=time.time()
p=subprocess.Popen(['unzip','-p',zp,name],stdout=subprocess.PIPE,bufsize=1<<22)
BIN=re.compile(rb'name="BIN">\s*<gen:value>(\d+)<');RS=re.compile(rb'<bldg:(RoofSurface|GroundSurface) .*?</bldg:\1>',re.S)
EXT=re.compile(rb'<gml:(exterior|interior)>.*?<gml:posList>([^<]+)<',re.S);PG=re.compile(rb'<gml:Polygon.*?</gml:Polygon>',re.S)
B=[];buf=b'';END=b'</bldg:Building>'
def do(c):
    m=BIN.search(c)
    if not m or m.group(1)[:1]!=b'1':return
    roofs=[];gz=1e9
    for s in RS.finditer(c):
        for pg in PG.findall(s.group(0)):
            rings=[]
            for k,pl in EXT.findall(pg):
                v=list(map(float,pl.split()));rings.append([(v[i],v[i+1],v[i+2]) for i in range(0,len(v)-3,3)])
            if not rings:continue
            if s.group(1)==b'GroundSurface':gz=min(gz,min(q[2] for q in rings[0]))
            else:roofs.append(rings)
    B.append((m.group(1).decode(),gz,roofs))
while 1:
    d=p.stdout.read(1<<23)
    if not d:break
    buf+=d;parts=buf.split(END);buf=parts.pop()
    for c in parts:do(c)
pickle.dump(B,open(out,'wb'),4)
n=sum(len(b[2]) for b in B);v=sum(len(r) for b in B for pg in b[2] for r in pg);print(name,'buildings',len(B),'roofs',n,'verts',v,round(time.time()-t),'s')
