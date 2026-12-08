"""Organizer-authenticated forum simulation; public endpoints disclose no submitted plans."""
import json
import secrets
import time
import hmac
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse, FileResponse
from pathlib import Path

PATH = '/api/forum-sabla'
ORIGIN = 'https://customerservices2040.github.io'
TOTAL_SECONDS = 30 * 60
TABLES = ['السبلة','الرؤية','الوفاق','البرزة','المشورة','العريش']
DEPS = {4:[1],5:[1,2],6:[4],7:[4],8:[4,5],10:[2],11:[1],12:[5]}
WEB = Path(__file__).resolve().parents[1] / 'web'

def analyze(matrix, cols):
    if not isinstance(matrix,list) or len(matrix)!=5 or any(not isinstance(row,list) or len(row)!=cols for row in matrix):
        raise HTTPException(400,'مصفوفة الموارد غير صحيحة')
    seen={}
    for i,row in enumerate(matrix):
        for task in row:
            if type(task) is not int or not 0<=task<=12:
                raise HTTPException(400,'بطاقة عمل غير معروفة')
            if not task: continue
            if task in seen or (task<=3 and i!=0):
                raise HTTPException(400,'تكرار أو توقيت غير صحيح')
            seen[task]=i
    for task,i in seen.items():
        if any(dep not in seen or seen[dep]>=i for dep in DEPS.get(task,[])):
            raise HTTPException(400,'يجب إكمال الاعتمادات في يوم سابق')
    return {'used':len(seen),'critical':sum(x in seen for x in range(1,9)),'missing':[x for x in range(1,9) if x not in seen]}

def install(app,store,auth,throttle):
    with store.db(True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS sabla_state(id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)')
        db.execute('CREATE TABLE IF NOT EXISTS sabla_codes(table_id INTEGER PRIMARY KEY, code TEXT NOT NULL)')
        db.execute('CREATE TABLE IF NOT EXISTS sabla_plans(table_id INTEGER, phase TEXT, payload TEXT NOT NULL, updated REAL NOT NULL, PRIMARY KEY(table_id,phase))')
        db.execute('INSERT OR IGNORE INTO sabla_state VALUES(1,?)',(json.dumps({'stage':0,'reveal':False,'running':False,'end':0,'remaining':300}),))
        saved=json.loads(db.execute('SELECT payload FROM sabla_state WHERE id=1').fetchone()[0])
        if saved.get('version')!=2:
            # Keep submitted plans and table codes. Convert only the live clock.
            stage=saved['stage']
            elapsed=sum([300,300,420,180,600][:stage])
            left=max(0,saved['end']-time.time()) if saved['running'] else saved['remaining']
            elapsed+=max(0,[300,300,420,180,600][stage]-left)
            remaining=max(0,TOTAL_SECONDS-int(elapsed))
            saved.update(version=2,remaining=remaining,end=time.time()+remaining if saved['running'] else 0,
                         finalOpen=stage in (2,3),initialOpen=stage==1)
            db.execute('UPDATE sabla_state SET payload=? WHERE id=1',(json.dumps(saved),))
        for i in range(6): db.execute('INSERT OR IGNORE INTO sabla_codes VALUES(?,?)',(i,secrets.token_hex(6)))
    def state(db):
        return json.loads(db.execute('SELECT payload FROM sabla_state WHERE id=1').fetchone()[0])
    def status(db):
        s=state(db)
        if s['running'] and s['end']<=time.time(): s.update(running=False,remaining=0)
        return dict(s,serverTime=time.time(),finalCount=db.execute("SELECT COUNT(*) FROM sabla_plans WHERE phase='final'").fetchone()[0])
    @app.options(PATH)
    def preflight(req:Request):
        if req.headers.get('origin')!=ORIGIN: raise HTTPException(403)
        return JSONResponse({},headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'})
    @app.get(PATH)
    def public():
        with store.db() as db:return status(db)
    @app.post(PATH)
    async def submit(req:Request):
        throttle(req,'sabla-submit',120,300)
        b=await req.json()
        if not isinstance(b,dict):raise HTTPException(400,'طلب غير صالح')
        table=b.get('table');phase=b.get('phase')
        if type(table) is not int or not 0<=table<6 or phase not in ('initial','final'):raise HTTPException(400,'بيانات الطاولة غير صحيحة')
        with store.db(True) as db:
            code=db.execute('SELECT code FROM sabla_codes WHERE table_id=?',(table,)).fetchone()[0]
            if not hmac.compare_digest(str(b.get('code',''))[:24].encode(),code.encode()):raise HTTPException(403,'رمز الطاولة غير صحيح')
            s=state(db)
            if not (s['initialOpen'] if phase=='initial' else s['finalOpen']):
                raise HTTPException(409,'استقبال هذه الخطة مغلق حاليا')
            facts=analyze(b.get('matrix'),3 if s['reveal'] else 4)
            decision=b.get('decision')
            if decision not in ('ready','escalate') or decision=='ready' and facts['critical']!=8 or b.get('consensus') is not True:
                raise HTTPException(400,'تحققوا من شروط التدشين والتوافق')
            payload={'matrix':b['matrix'],'decision':decision,'consensus':True,'facts':facts}
            for k,n in [('owners',3500),('deferred',2000),('risks',2500),('adaptation',2000)]:
                v=b.get(k,'')
                if not isinstance(v,str) or len(v)>n or not v.strip() and (k in ('owners','risks') or k=='adaptation' and s['reveal']):
                    raise HTTPException(400,'استكملوا الحقول المطلوبة')
                payload[k]=v.strip()
            db.execute('INSERT INTO sabla_plans VALUES(?,?,?,?) ON CONFLICT(table_id,phase) DO UPDATE SET payload=excluded.payload,updated=excluded.updated',(table,phase,json.dumps(payload,ensure_ascii=False),time.time()))
        return {'received':True,'phase':phase}
    @app.get('/api/admin/sabla')
    def admin(req:Request):
        auth(req,'organizer')
        with store.db() as db:
            return {'state':status(db),'taskNames':['نطاق الخدمة', 'التجهيز التقني', 'استمرارية الأعمال', 'الإجراءات', 'الاختبار التقني', 'التأهيل', 'التواصل', 'الجاهزية والإسناد', 'أسئلة شائعة موسعة', 'اختبارات إضافية', 'مواد تدريبية موسعة', 'لوحة متابعة إضافية'],'tables':[{ 'id':r['table_id'],'name':TABLES[r['table_id']],'code':r['code']} for r in db.execute('SELECT * FROM sabla_codes ORDER BY table_id')],'plans':[dict(table=TABLES[r['table_id']],phase=r['phase'],updated=r['updated'],**json.loads(r['payload'])) for r in db.execute('SELECT * FROM sabla_plans ORDER BY table_id,phase')]}
    @app.post('/api/admin/sabla')
    async def command(req:Request):
        auth(req,'organizer',True);b=await req.json();action=b.get('action')
        with store.db(True) as db:
            s=state(db);now=time.time()
            if action in ('open-final','close-final'):
                s['finalOpen']=action=='open-final'
                s['initialOpen']=False
                s['stage']=3 if s['finalOpen'] else 4
            elif action in ('open-initial','close-initial'):
                if s['reveal'] or s['finalOpen']:raise HTTPException(409,'بدأت مراجعة الخطة النهائية')
                s.update(initialOpen=action=='open-initial',stage=1)
            elif action=='reveal':
                if s['finalOpen']:raise HTTPException(409,'أغلق استقبال الخطط قبل إعلان المستجد')
                s.update(reveal=True,initialOpen=False,stage=2)
            elif action=='start':
                if not s['running'] and s['remaining']>0:s.update(running=True,end=now+s['remaining'])
            elif action=='pause':
                if s['running']:s.update(running=False,remaining=max(0,int(s['end']-now+0.999)),end=0)
            elif action=='restart':s.update(running=False,remaining=TOTAL_SECONDS,end=0)
            else:raise HTTPException(400,'أمر غير معروف')
            db.execute('UPDATE sabla_state SET payload=? WHERE id=1',(json.dumps(s),))
            return status(db)
    @app.get('/api/admin/sabla/export')
    def export(req:Request):
        data=admin(req)
        return JSONResponse(data['plans'],headers={'Content-Disposition':'attachment; filename="sabla-plans.json"'})
    @app.get('/forum-admin')
    def panel():return FileResponse(WEB/'forum-admin.html')

