"""Máy chủ Firebase giả (Auth + Firestore REST) cho bộ kiểm tra: chạy hoàn toàn trong trình duyệt thử, không chạm dữ liệu thật."""
import hashlib, json, uuid, re
from urllib.parse import urlparse, parse_qs, unquote
USERS={}; DOCS={}; LOG=[]; READS=[]
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
ROOT="/v1/projects/song-danang/databases/(default)/documents/"
def J(route,code,obj): route.fulfill(status=code,content_type="application/json",headers=H,body=json.dumps(obj))
def stamp(path): return "t"+hashlib.md5(json.dumps(DOCS[path],sort_keys=True).encode()).hexdigest()  # thay cho updateTime: đổi nội dung là đổi dấu
def doc(path): return {"name":"projects/song-danang/databases/(default)/documents/"+path,"fields":DOCS[path],"updateTime":stamp(path)}
def handler(route):
    req=route.request; url=req.url
    if req.method=="OPTIONS": return route.fulfill(status=204,headers=H,body="")
    if "accounts:signUp" in url:
        b=json.loads(req.post_data)
        if "email" not in b:
            uid="guest"+uuid.uuid4().hex[:15]; return J(route,200,{"localId":uid,"idToken":"tok-"+uid,"refreshToken":"r-"+uid,"expiresIn":"3600"})
        if b["email"] in USERS: return J(route,400,{"error":{"message":"EMAIL_EXISTS"}})
        uid=uuid.uuid4().hex[:20]; USERS[b["email"]]=(b["password"],uid)
        return J(route,200,{"localId":uid,"idToken":"tok-"+uid,"refreshToken":"r-"+uid,"expiresIn":"3600"})
    if "accounts:signInWithPassword" in url:
        b=json.loads(req.post_data); u=USERS.get(b["email"])
        if not u or u[0]!=b["password"]: return J(route,400,{"error":{"message":"INVALID_LOGIN_CREDENTIALS"}})
        return J(route,200,{"localId":u[1],"idToken":"tok-"+u[1],"refreshToken":"r-"+u[1],"expiresIn":"3600"})
    if "accounts:update" in url:
        b=json.loads(req.post_data); uid=b["idToken"][4:]
        for em,(pw,u) in list(USERS.items()):
            if u==uid: USERS[em]=(b["password"],u); LOG.append(("pwchange",uid)); return J(route,200,{"localId":uid,"idToken":"tok-"+uid,"refreshToken":"r-"+uid,"expiresIn":"3600"})
        return J(route,400,{"error":{"message":"INVALID_ID_TOKEN"}})
    if "securetoken.googleapis.com" in url:
        rt=parse_qs(req.post_data)["refresh_token"][0]; uid=rt[2:]; LOG.append(("refresh",uid))
        return J(route,200,{"user_id":uid,"id_token":"tok-"+uid,"refresh_token":rt,"expires_in":"3600"})
    pu=urlparse(url); path=unquote(pu.path)
    if ROOT in path:
        _p=path.split(ROOT)[1].strip("/")
        if req.method=="GET" and (_p.startswith("legacy/") or _p.startswith("recovery/")) and _p.count("/")==1:
            return J(route,200,doc(_p)) if _p in DOCS else J(route,404,{"error":{"status":"NOT_FOUND"}})
        if not (req.headers.get("authorization") or "").startswith("Bearer tok-"): return J(route,403,{"error":{"status":"PERMISSION_DENIED"}})
        p=path.split(ROOT)[1].strip("/"); q=parse_qs(pu.query); segs=p.split("/")
        LOG.append((req.method,p))
        if req.method=="POST" and p.endswith(":runQuery"):
            parent=p[:-9]; sq=json.loads(req.post_data)["structuredQuery"]; col=sq["from"][0]["collectionId"]
            ff=sq["where"]["fieldFilter"]; fld=ff["field"]["fieldPath"]; after=int(ff["value"]["integerValue"])
            kids=[k for k in DOCS if k.startswith(parent+"/"+col+"/") and k.count("/")==parent.count("/")+2 and int(DOCS[k].get(fld,{}).get("integerValue","0"))>after]
            kids.sort(key=lambda k:int(DOCS[k][fld]["integerValue"])); kids=kids[:sq.get("limit",50)]
            READS.append(max(1,len(kids)))
            return J(route,200,[{"document":doc(k)} for k in kids] or [{"readTime":"x"}])
        if req.method=="GET":
            if len(segs)%2==0:
                READS.append(1)
                return J(route,200,doc(p)) if p in DOCS else J(route,404,{"error":{"status":"NOT_FOUND"}})
            kids=[k for k in DOCS if k.startswith(p+"/") and k.count("/")==p.count("/")+1]
            ob=q.get("orderBy",[None])[0]
            if ob:
                f,*d=ob.split(" "); kids.sort(key=lambda k:int(DOCS[k].get(f,{}).get("integerValue","0")),reverse=bool(d and d[0]=="desc"))
            n=int(q.get("pageSize",["300"])[0]); READS.append(max(1,len(kids[:n]))); return J(route,200,{"documents":[doc(k) for k in kids[:n]]})
        if req.method=="PATCH":
            b=json.loads(req.post_data)["fields"]
            if q.get("currentDocument.exists",[""])[0]=="false" and p in DOCS: return J(route,409,{"error":{"status":"ALREADY_EXISTS"}})
            if q.get("currentDocument.exists",[""])[0]=="true" and p not in DOCS: return J(route,404,{"error":{"status":"NOT_FOUND"}})
            want=q.get("currentDocument.updateTime",[None])[0]
            if want and (p not in DOCS or stamp(p)!=want): return J(route,400,{"error":{"status":"FAILED_PRECONDITION"}})
            mask=q.get("updateMask.fieldPaths")
            if mask and p in DOCS: DOCS[p].update({k:b[k] for k in mask})
            else: DOCS[p]=b
            return J(route,200,doc(p))
        if req.method=="POST":
            k=p+"/"+uuid.uuid4().hex[:16]; DOCS[k]=json.loads(req.post_data)["fields"]; return J(route,200,doc(k))
        if req.method=="DELETE":
            DOCS.pop(p,None); return J(route,200,{})
    route.fulfill(status=404,body="")
