"""Six-table council. Roles are scoped to the session and private decisions stay off the public guide."""
from pathlib import Path
import hashlib
import hmac
import json
import secrets
import time
from starlette.concurrency import run_in_threadpool
from fastapi import HTTPException, Request, Response
from .forum_room import accepting, wall_id
from .evaluations import evaluation_open as eval_open, FORUM_ORIGIN
from .core import local_date

PATH='/api/forum-council'
KEY='council_dec2026_v1'
DATA=Path(__file__).resolve().parents[2]/'overrides/forum/council-data.js'
EDITABLE=set('axis desc impact solution govWants owner priority kpi duration resources innov divViews divWants divAlt divAltOwner divAltPriority divAltKpi divAltDuration divAltResources'.split())

def catalog():
    data=json.loads(DATA.read_text(encoding='utf-8').split('=',1)[1].strip().removesuffix(';'))
    return {c['key']:[t['id'] for t in data['records'] if t['chapter']==c['key'] or c['key'] in t.get('sharedDivisions',{})]
            for c in data['chapters'] if c['key']!='all'}

def read(db):
    row=db.execute('SELECT value FROM settings WHERE key=?',(KEY,)).fetchone()
    return json.loads(row[0]) if row else None

def save(db,state):
    db.execute('INSERT OR REPLACE INTO settings VALUES (?,?)',(KEY,json.dumps(state,ensure_ascii=False)))

def status(db):
    """One guide poll, independent of whether the presenter has started broadcasting."""
    state=db.execute("SELECT json_extract(value,'$.published') FROM settings WHERE key=?",(KEY,)).fetchone()
    row=db.execute('SELECT payload FROM sabla_state WHERE id=1').fetchone()
    activity=json.loads(row[0]) if row else {}
    opened=db.execute("SELECT value FROM settings WHERE key='open'").fetchone()[0]=='true'
    until=float(db.execute("SELECT value FROM settings WHERE key='close_at'").fetchone()[0])
    seconds=max(0,round(activity.get('end',0)-time.time())) if activity.get('running') else activity.get('remaining',1800)
    return dict(date=local_date(),activity=dict(seconds=seconds,running=bool(activity.get('running') and seconds),reveal=bool(activity.get('reveal'))),arrival=opened and until>time.time(),room=wall_id(db),
                pride=accepting(db),days=[d for d in (1,2) if eval_open(db,d)],
                initial=bool(activity.get('initialOpen')),final=bool(activity.get('finalOpen')),
                council='published' if state and state[0] else 'open' if state else 'closed')

def install(app,store,auth,throttle,digest):
    groups=catalog()
    shared = {}
    for seat, ids in groups.items():
        for topic in ids:
            shared.setdefault(topic, []).append(seat)
    shared = {topic: seats for topic, seats in shared.items() if len(seats) > 1}

    def hostkey(s):return digest('forum-council:'+s['id'])
    def seatkey(s,k):return hashlib.sha256((hostkey(s)+':'+k).encode()).hexdigest()
    def code(s,k):return str(int(digest('join:'+s['id']+':'+k)[:16],16)%1000000).zfill(6)
    def view(s,role):
        if role == 'host':
            tables = s['tables']
        elif role == 'screen':
            tables = {seat: table for seat, table in s['tables'].items() if table['approved']}
        else:
            tables = {role: s['tables'][role]} if role in groups else {}
        tables = {seat: {**table, 'entries': {topic: item for topic, item in table['entries'].items()
                                            if topic in groups[seat]}}
                  for seat, table in tables.items()}
        result=dict(id=s['id'],layoutVersion='six-v2',role=role,revision=s['revision'],published=s['published'],tables=tables)
        if role=='host':result['codes']={k:code(s,k) for k in groups}
        return result
    def begin(db):
        s=read(db)
        if not s:
            s=dict(id=secrets.token_hex(16),published=False,revision=0,
                   tables={k:dict(entries={},version=0,approved=False) for k in groups})
            save(db,s)
        return dict(id=s['id'],key=hostkey(s),published=s['published'],codes={k:code(s,k) for k in groups})

    @app.post('/api/admin/council')
    def launch(req:Request):
        user=auth(req,'organizer',True)
        with store.db(True) as db:
            store.audit(db,user['username'],'open_council')
            return begin(db)

    def join(s,b):
        k=str(b.get('seat',''))
        pin=str(b.get('code',''))
        if k not in groups or not pin.isascii() or not hmac.compare_digest(pin,code(s,k)):
            raise HTTPException(400,'تحقق من اختيار الطاولة والرمز الذي زودك به الميسر')
        return {'id':s['id'],'key':seatkey(s,k),'seat':k}

    # A simple cross-origin POST for clients where the JSON preflight fails.
    # Only the read-only seat exchange is supported here.
    @app.post(PATH+'/join')
    async def join_plain(req:Request):
        if req.headers.get('origin')!=FORUM_ORIGIN:
            raise HTTPException(403,'مصدر الطلب غير معتمد')
        if req.headers.get('content-type','').split(';')[0].strip()!='text/plain':
            raise HTTPException(415,'صيغة الطلب غير صحيحة')
        payload=await req.body()
        if len(payload)!=8 or payload[1:2]!=b':' or not payload[:1].isdigit() or not payload[2:].isdigit():
            raise HTTPException(400,'تحقق من رقم الطاولة والرمز')
        return await run_in_threadpool(request,req,body=dict(action='join',seat=payload[:1].decode(),code=payload[2:].decode()))

    @app.options(PATH)
    def cors():
        return Response(status_code=204,headers={'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
                                               'Access-Control-Allow-Headers':'Authorization, Content-Type'})

    @app.get(PATH)
    @app.post(PATH)
    def request(req:Request,id:str='',body:dict|None=None):
        post=req.method=='POST'
        b=body if post and body else {}
        action=b.get('action')
        if action=='join':throttle(req,'council-code',90,300)
        with store.db(post) as db:
            if action=='launch':
                from .programme import KEY as broadcast
                row=db.execute('SELECT value FROM settings WHERE key=?',(broadcast,)).fetchone()
                slot=json.loads(row[0]) if row else {}
                token=hashlib.sha256(str(b.get('token','')).encode()).hexdigest()
                if slot.get('expires',0)<=time.time() or not hmac.compare_digest(token,slot.get('digest','')):
                    raise HTTPException(403,'افتح الجلسة من إدارة المنصة بحساب الميسر')
                return begin(db)
            s=read(db)
            if not post and not id:
                return view(s,'screen') if s else {'published':False,'tables':{},'revision':0}
            if not s:raise HTTPException(409,'لم يفتح الميسر جلسة المشورة بعد')
            if action=='join':return join(s,b)
            if s['id']!=id:
                row=db.execute('SELECT value FROM settings WHERE key=?',(KEY+'_archive_'+id,)).fetchone()
                if not row or post:raise HTTPException(404,'استعمل رابط الجلسة الحالية من دليل المشارك')
                s=json.loads(row[0])
            bearer=req.headers.get('authorization','')
            roles={k:seatkey(s,k) for k in [*groups,'screen']}
            roles['host']=hostkey(s)
            role=next((k for k,v in roles.items() if hmac.compare_digest(bearer,'Bearer '+v)),None)
            if not role:raise HTTPException(403,'افتح الجلسة من دليل المشارك أو من إدارة المنصة')
            if not post:return view(s,role)
            if action=='restart' and role=='host' and s['published'] and b.get('version')==s['revision']:
                db.execute('INSERT INTO settings VALUES(?,?)',(KEY+'_archive_'+id,json.dumps(s,ensure_ascii=False)))
                new=dict(id=secrets.token_hex(16),published=False,revision=0,
                         tables={k:dict(entries={},version=0,approved=False) for k in groups})
                save(db,new)
                return dict(role='host',**begin(db))
            if s['published']:raise HTTPException(409,'تم اعتماد نتائج هذه الجلسة وعرضها')
            seat=str(b.get('seat')) if role=='host' else role
            table=s['tables'].get(seat)
            version=b.get('version')
            if action=='submit' and role in groups:
                topic=b.get('id')
                if topic not in groups[role]:raise HTTPException(400,'هذا المحور لا يخص الطاولة المحددة')
                old=table['entries'].get(topic,{})
                if table['approved'] or version!=old.get('version',0):raise HTTPException(409,'تغيرت الصياغة. راجع النسخة الأخيرة')
                fields=b.get('changes')
                if not isinstance(fields,dict) or any(k not in EDITABLE or not isinstance(v,str) or len(v)>12000 or (k=='axis' and not v.strip()) for k,v in fields.items()):
                    raise HTTPException(400,'راجع بيانات المحور')
                table['entries'][topic]={'version':version+1,'changes':fields}
                table['version']+=1
            elif role!='host':raise HTTPException(403,'هذه العملية مخصصة للميسر')
            elif action in ('approve','reopen') and table:
                if table['version']!=version:raise HTTPException(409,'راجع أحدث ردود الطاولة')
                if action=='approve' and not set(groups[seat]).issubset(table['entries']):
                    raise HTTPException(409,'لم تصل كل محاور الطاولة')
                table['approved']=action=='approve'
                table['version']+=1
            elif action=='publish':
                if version!=s['revision'] or not all(t['approved'] for t in s['tables'].values()):
                    raise HTTPException(409,'راجع اعتماد جميع الطاولات قبل العرض')
                for topic, seats in shared.items():
                    if len({json.dumps(s['tables'][k]['entries'][topic]['changes'],sort_keys=True) for k in seats})!=1:
                        raise HTTPException(409,'وحدوا صياغة المحور المشترك قبل العرض')
                s['published']=True
            else:raise HTTPException(400,'إجراء غير متاح')
            s['revision']+=1
            save(db,s)
            return view(s,role)
