"""Organizer-authenticated forum simulation; public endpoints disclose no submitted plans."""
import hashlib
import json
import time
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
        raise HTTPException(400,'راجعوا عدد الأيام والفرق بعد المستجد')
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
            raise HTTPException(400,'جدولوا كل متطلب في يوم يسبق العمل المرتبط به')
    return {'used':len(seen),'critical':sum(x in seen for x in range(1,9)),'missing':[x for x in range(1,9) if x not in seen]}

def install(app,store,auth,throttle):
    with store.db(True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS sabla_state(id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)')
        db.execute('CREATE TABLE IF NOT EXISTS sabla_plans(table_id INTEGER, phase TEXT, payload TEXT NOT NULL, updated REAL NOT NULL, PRIMARY KEY(table_id,phase))')
        db.execute('INSERT OR IGNORE INTO sabla_state VALUES(1,?)',(json.dumps({'stage':0,'reveal':False,'running':False,'end':0,'remaining':300}),))
        db.execute('CREATE TABLE IF NOT EXISTS sabla_progress(table_id INTEGER PRIMARY KEY, assigned INTEGER, updated REAL)')
        saved=json.loads(db.execute('SELECT payload FROM sabla_state WHERE id=1').fetchone()[0])
        if saved.get('version')!=2:
            # Keep submitted plans. Convert only the live clock.
            stage=saved['stage']
            elapsed=sum([300,300,420,180,600][:stage])
            left=max(0,saved['end']-time.time()) if saved['running'] else saved['remaining']
            elapsed+=max(0,[300,300,420,180,600][stage]-left)
            remaining=max(0,TOTAL_SECONDS-int(elapsed))
            saved.update(version=2,remaining=remaining,end=time.time()+remaining if saved['running'] else 0,
                         finalOpen=stage in (2,3),initialOpen=stage==1)
            db.execute('UPDATE sabla_state SET payload=? WHERE id=1',(json.dumps(saved),))
    def state(db):
        s=json.loads(db.execute('SELECT payload FROM sabla_state WHERE id=1').fetchone()[0])
        if s['running'] and s['end']<=time.time():
            s.update(running=False,remaining=0,initialOpen=False,finalOpen=False)
        return s
    def status(db):
        s=state(db)
        if s['running'] and s['end']<=time.time(): s.update(running=False,remaining=0)
        return dict(s,serverTime=time.time(),finalCount=db.execute("SELECT COUNT(*) FROM sabla_plans WHERE phase='final'").fetchone()[0])
    def summary(db):
        plans=[json.loads(r[0]) for r in db.execute("SELECT payload FROM sabla_plans WHERE phase='final'")]
        affected=moved=deferred=0
        compared=0
        for p in plans:
            if not p.get('original'):continue
            compared+=1
            current={task for row in p['matrix'] for task in row}
            for row in p['original']:
                if row[3]:
                    affected+=1
                    if row[3] in current:moved+=1
                    else:deferred+=1
        return dict(compared=compared,affected=affected,moved=moved,deferred=deferred,total=len(plans),ready=sum(p['decision']=='ready' for p in plans),
                    firstDay=[sum(task in p['matrix'][0] for p in plans) for task in range(1,13)])
    @app.options(PATH)
    def preflight(req:Request):
        if req.headers.get('origin')!=ORIGIN: raise HTTPException(403)
        return JSONResponse({},headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'})
    @app.get(PATH)
    def public():
        with store.db() as db:
            snapshot=status(db)
            if snapshot.get('locked'):snapshot['results']=summary(db)
            return snapshot
    @app.post(PATH)
    async def submit(req:Request):
        b=await req.json()
        if not isinstance(b,dict):raise HTTPException(400,'طلب غير صالح')
        table=b.get('table');phase=b.get('phase')
        progress_request=b.get('kind')=='progress'
        throttle(req,'sabla-progress' if progress_request else 'sabla-submit',600 if progress_request else 120,300)
        if progress_request:
            assigned=b.get('assigned')
            if type(table)!=int or not 0<=table<6 or type(assigned)!=int or not 0<=assigned<=8:raise HTTPException(400,'تقدم غير صالح')
            with store.db(True) as db:
                if not state(db).get('locked'):
                    db.execute('INSERT OR REPLACE INTO sabla_progress VALUES(?,?,?)',(table,assigned,time.time()))
            return {'received':True}
        if type(table) is not int or not 0<=table<6 or phase not in ('initial','final'):raise HTTPException(400,'بيانات الطاولة غير صحيحة')
        with store.db(True) as db:
            s=state(db)
            request_id=b.get('requestId','')
            if not isinstance(request_id,str) or len(request_id)>80:raise HTTPException(400,'تعذر تحديد نسخة الطلب')
            owner=b.get('editKey','')
            if not isinstance(owner,str) or not 24<=len(owner)<=100:raise HTTPException(400,'حدثوا صفحة النشاط وأعيدوا المراجعة')
            digest=hashlib.sha256(owner.encode()).hexdigest()
            prior=db.execute('SELECT payload FROM sabla_plans WHERE table_id=? AND phase=?',(table,phase)).fetchone()
            previous=json.loads(prior[0]) if prior else {}
            if previous and previous.get('_owner')!=digest:raise HTTPException(409,'للطاولة خطة مستلمة. يراجعها المشارك الذي أرسلها من جهازه.')
            if request_id and previous.get('_request')==request_id:
                return {'received':True,'phase':phase,'revision':previous['revision']}
            if s.get('locked'):raise HTTPException(409,'اعتمد الميسر النتائج وأغلق التعديل')
            if not (s['initialOpen'] if phase=='initial' else s['finalOpen']):
                raise HTTPException(409,'استقبال هذه الخطة مغلق حاليا')
            facts=analyze(b.get('matrix'),3 if s['reveal'] else 4)
            if not facts['used']:raise HTTPException(400,'أسندوا عملا واحدا على الأقل قبل الإرسال')
            decision=b.get('decision')
            if decision not in ('ready','escalate') or decision=='ready' and facts['critical']!=8 or b.get('consensus') is not True:
                raise HTTPException(400,'تحققوا من شروط التدشين والتوافق')
            payload={'matrix':b['matrix'],'decision':decision,'consensus':True,'facts':facts}
            for k,n in [('owners',3500),('deferred',2000),('risks',2500),('adaptation',2000)]:
                v=b.get(k,'')
                if not isinstance(v,str) or len(v)>n or not v.strip() and (k in ('owners','risks') or k=='adaptation' and s['reveal']):
                    raise HTTPException(400,'استكملوا الحقول المطلوبة')
                payload[k]=v.strip()
            original=b.get('original')
            if original is not None:
                if not isinstance(original,list) or len(original)!=5 or any(not isinstance(row,list) or len(row)!=4 or any(type(x)!=int or not 0<=x<=12 for x in row) for row in original):raise HTTPException(400,'تعذرت قراءة الخطة الأصلية')
                payload['original']=original
            revision=previous.get('revision',0)
            if previous and all(payload.get(k)==previous.get(k) for k in set(payload)|set(previous) if k not in ('revision','_owner','_request')):
                return {'received':True,'phase':phase,'revision':revision}
            if b.get('revision',0)!=revision:raise HTTPException(409,'تغيرت نسخة الخطة. راجعوا آخر نسخة مرسلة قبل تعديلها.')
            payload.update(_request=request_id,_owner=digest,revision=revision+1)
            db.execute('INSERT INTO sabla_plans VALUES(?,?,?,?) ON CONFLICT(table_id,phase) DO UPDATE SET payload=excluded.payload,updated=excluded.updated',(table,phase,json.dumps(payload,ensure_ascii=False),time.time()))
        return {'received':True,'phase':phase,'revision':payload['revision']}
    @app.get('/api/admin/sabla')
    def admin(req:Request):
        auth(req,'organizer')
        with store.db() as db:
            return {'state':status(db),'progress':{r[0]:r[1] for r in db.execute('SELECT table_id,assigned FROM sabla_progress')},'taskNames':['نطاق الخدمة', 'التجهيز التقني', 'استمرارية الأعمال', 'الإجراءات', 'الاختبار التقني', 'التأهيل', 'التواصل', 'الجاهزية والإسناد', 'أسئلة شائعة موسعة', 'اختبارات إضافية', 'مواد تدريبية موسعة', 'لوحة متابعة إضافية'],'tables':[{'id':i,'name':name} for i,name in enumerate(TABLES)],'plans':[dict(table=TABLES[r['table_id']],phase=r['phase'],updated=r['updated'],**{k:v for k,v in json.loads(r['payload']).items() if not k.startswith('_')}) for r in db.execute('SELECT * FROM sabla_plans ORDER BY table_id,phase')]}
    @app.post('/api/admin/sabla')
    async def command(req:Request):
        auth(req,'organizer',True);b=await req.json();action=b.get('action')
        with store.db(True) as db:
            s=state(db);now=time.time()
            if s.get('locked') and action!='unlock':raise HTTPException(409,'افتح التعديل أولا')
            if action=='lock':
                if not db.execute("SELECT 1 FROM sabla_plans WHERE phase='final' LIMIT 1").fetchone():raise HTTPException(409,'لم تصل خطة نهائية بعد')
                s.update(locked=True,initialOpen=False,finalOpen=False,running=False,remaining=max(0,int(s['end']-now)) if s['running'] else s['remaining'])
            elif action=='unlock':s.update(locked=False)
            elif action=='extend':
                if s['running']:s['end']+=300
                else:s['remaining']+=300
            elif action=='begin':
                if s['reveal'] or s['finalOpen']:raise HTTPException(409,'بدأت مراجعة الخطط')
                if not s['remaining']:raise HTTPException(409,'مدد الوقت قبل البدء')
                s.update(stage=1,initialOpen=True,running=True,end=s['end'] if s['running'] else now+s['remaining'])
            elif action in ('open-final','close-final'):
                s['finalOpen']=action=='open-final'
                s['initialOpen']=False
                s['stage']=3 if s['finalOpen'] else 4
            elif action in ('open-initial','close-initial'):
                if s['reveal'] or s['finalOpen']:raise HTTPException(409,'بدأت مراجعة الخطة النهائية')
                s.update(initialOpen=action=='open-initial',stage=1)
            elif action=='reveal':
                if not s['reveal']:
                    s.update(reveal=True,revealedAt=now,initialOpen=False,stage=3 if s['finalOpen'] else 2)
            elif action=='cancel-reveal':
                s.update(reveal=False,revealedAt=0)
                if s['stage']==2:s['stage']=0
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


