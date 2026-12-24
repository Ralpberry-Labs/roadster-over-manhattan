import pickle,json,struct,array
R='../data/raw/';B=pickle.load(open(R+'roofs12.pkl','rb'))+pickle.load(open(R+'roofs13.pkl','rb'))
f=array.array('d');idx=[]
for b,gz,roofs in B:
    rr=[]
    for pg in roofs:
        rs=[]
        for r in pg:
            rs.append(len(r))
            for p in r:f.extend(p)
        rr.append(rs)
    idx.append([b,gz,rr])
f.tofile(open(R+'roofs.f64','wb'));json.dump(idx,open(R+'roofs.idx.json','w'));print(len(idx),len(f)//3)
