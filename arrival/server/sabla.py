"""Organizer-authenticated forum simulation; public endpoints disclose no submitted plans."""
import json
import time
from .core import participation_revision
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse, FileResponse
from pathlib import Path

PATH = '/api/forum-sabla'
ORIGIN = 'https://customerservices2040.github.io'
TOTAL_SECONDS = 30 * 60
TABLES = ['السبلة','الرؤية','الوفاق','البرزة','المشورة','السمت']
TASK_NAMES = ['١ · إعداد الخطة الاتصالية والإعلامية', '٢ · تحليل الأعمال وتحديد المتطلبات التقنية ومسارات الخدمة', '٣ · تهيئة مقدمي الخدمة والتقسيمات الداعمة وقنوات التواصل الرقمي', '٤ · تحديد الاحتياجات اللوجستية والبشرية', '٥ · التدشين النهائي للمنفعة', '٦ · إعداد سجل المخاطر وضمان الحوكمة والامتثال', '٧ · تطوير الشاشات والأنظمة وتهيئتها', '٨ · تحديد الشركاء والدعم المطلوب', '٩ · إعداد الأدلة الاسترشادية وأدلة المستخدم', '١٠ · التدشين المبدئي للمنفعة', '١١ · فحص الشاشات والأنظمة والقنوات الرقمية واعتمادها', '١٢ · إقامة ملتقى إعلامي تمهيدا لتدشين المنفعة']
# Values are public card numbers; their sequence is organizer-only.
REFERENCE = (2, 4, 7, 9, 1, 6, 3, 8, 11, 12, 10, 5)
WEB = Path(__file__).resolve().parents[1] / 'web'

def analyze(matrix, reveal):
    reference = [task for task in REFERENCE if reveal or task != 12]
    if not isinstance(matrix,list) or len(matrix)!=5 or any(not isinstance(day,list) or len(day)>3 for day in matrix):
        raise HTTPException(400,'وزعوا المهام على خمسة أيام، بحد أقصى ثلاث مهام في اليوم.')
    sequence=[]
    for day in matrix:
        for task in day:
            if type(task) is not int or task not in [0,*reference]:
                raise HTTPException(400,'تتضمن الخطة مهمة غير متاحة.')
            if task: sequence.append(task)
    if sorted(sequence)!=sorted(reference):
        raise HTTPException(400,'يجب إدراج كل مهمة متاحة مرة واحدة.')
    positions={task:i for i,task in enumerate(sequence)}
    correct=sum(positions[a]<positions[b] for i,a in enumerate(reference) for b in reference[i+1:])
    total=len(reference)*(len(reference)-1)//2
    return {'correct':correct,'total':total,'percent':round(100*correct/total,1),'reference':reference}

def install(app,store,auth,throttle):
    with store.db(True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS sabla_state(id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)')
        db.execute('CREATE TABLE IF NOT EXISTS sabla_priority_plans(table_id INTEGER, phase TEXT, payload TEXT NOT NULL, updated REAL NOT NULL, PRIMARY KEY(table_id,phase))')
        db.execute('INSERT OR IGNORE INTO sabla_state VALUES(1,?)',(json.dumps({'stage':0,'reveal':False,'running':False,'end':0,'remaining':300}),))
        saved=json.loads(db.execute('SELECT payload FROM sabla_state WHERE id=1').fetchone()[0])
        if saved.get('version')!=3:
            saved.update(version=3,stage=0,reveal=False,revealedAt=0,running=False,end=0,remaining=TOTAL_SECONDS,finalOpen=False,initialOpen=False)
            db.execute('UPDATE sabla_state SET payload=? WHERE id=1',(json.dumps(saved),))
        elif saved.get('initialOpen') or (saved.get('finalOpen') and not saved.get('reveal')):
            saved.update(initialOpen=False, finalOpen=False, stage=2 if saved.get('reveal') else 0)
            db.execute('UPDATE sabla_state SET payload=? WHERE id=1',(json.dumps(saved),))
    def state(db):
        return json.loads(db.execute('SELECT payload FROM sabla_state WHERE id=1').fetchone()[0])
    def status(db):
        s=state(db)
        if s['running'] and s['end']<=time.time(): s.update(running=False,remaining=0)
        return dict(s,revision=participation_revision(db,"plans"),serverTime=time.time(),finalCount=db.execute("SELECT COUNT(*) FROM sabla_priority_plans WHERE phase='final'").fetchone()[0])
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
            s=state(db)
            if not s['reveal']:
                raise HTTPException(409,'يمكن تسليم الخطة بعد إعلان التحديث العاجل وإدراج المهمة الجديدة.')
            if phase != 'final' or not s['finalOpen']:
                raise HTTPException(409,'استقبال هذه الخطة مغلق حاليا')
            if b.get('revision',0)!=participation_revision(db,'plans') or b.get('version')!=3 or b.get('reveal') is not s['reveal']:
                raise HTTPException(409,'تغيرت حالة النشاط. حدثوا الاستمارة وراجعوا المهام المتاحة.')
            facts=analyze(b.get('matrix'),s['reveal'])
            if b.get('consensus') is not True:
                raise HTTPException(400,'أكدوا توافق أعضاء الطاولة على الخطة')
            payload={'version':3,'reveal':s['reveal'],'matrix':b['matrix'],'consensus':True,'facts':facts}
            for k,n in [('owners',3500),('deferred',2000),('risks',2500),('adaptation',2000)]:
                v=b.get(k,'')
                if not isinstance(v,str) or len(v)>n or not v.strip() and (k in ('owners','risks') or k=='adaptation' and s['reveal']):
                    raise HTTPException(400,'استكملوا الحقول المطلوبة')
                payload[k]=v.strip()
            if phase=='final' and s['reveal']:
                previous=db.execute("SELECT payload FROM sabla_priority_plans WHERE table_id=? ORDER BY CASE phase WHEN 'final' THEN 0 ELSE 1 END",(table,)).fetchall()
                for row in previous:
                    prior=json.loads(row[0])
                    original=prior.get('beforeUpdate') if prior.get('reveal') else prior
                    if original:
                        payload['beforeUpdate']=original
                        break
            db.execute('INSERT INTO sabla_priority_plans VALUES(?,?,?,?) ON CONFLICT(table_id,phase) DO UPDATE SET payload=excluded.payload,updated=excluded.updated',(table,phase,json.dumps(payload,ensure_ascii=False),time.time()))
        return {'received':True,'phase':phase}
    @app.get('/api/admin/sabla')
    def admin(req:Request):
        auth(req,'organizer')
        with store.db() as db:
            return {'state':status(db),'taskNames':TASK_NAMES,'tables':[{'id':i,'name':name} for i,name in enumerate(TABLES)],'plans':[dict(table=TABLES[r['table_id']],phase=r['phase'],updated=r['updated'],**json.loads(r['payload'])) for r in db.execute('SELECT * FROM sabla_priority_plans ORDER BY table_id,phase')]}
    @app.post('/api/admin/sabla')
    async def command(req:Request):
        auth(req,'organizer',True);b=await req.json();action=b.get('action')
        with store.db(True) as db:
            s=state(db);now=time.time()
            if action in ('open-final','close-final'):
                if action=='open-final' and not s['reveal']:
                    raise HTTPException(409,'أعلن التحديث العاجل قبل فتح استقبال الخطط.')
                s['finalOpen']=action=='open-final'
                s['initialOpen']=False
                s['stage']=3 if s['finalOpen'] else 4
            elif action in ('open-initial','close-initial'):
                if action=='open-initial':
                    raise HTTPException(409,'الخطة قبل التحديث العاجل مسودة محفوظة لدى الطاولة.')
                s['initialOpen']=False
            elif action=='reveal':
                if not s['reveal']:
                    s.update(reveal=True,revealedAt=now,initialOpen=False,stage=3 if s['finalOpen'] else 2)
            elif action=='cancel-reveal':
                s.update(reveal=False,revealedAt=0,initialOpen=False,finalOpen=False,stage=0)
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
    @app.get('/api/admin/sabla/archive')
    def archive(req:Request):
        auth(req,'organizer')
        with store.db() as db:
            exists=db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sabla_plans'").fetchone()
            previous=[] if not exists else [dict(table=TABLES[r['table_id']],phase=r['phase'],**json.loads(r['payload'])) for r in db.execute('SELECT * FROM sabla_plans ORDER BY table_id,phase')]
        return JSONResponse(previous,headers={'Content-Disposition':'attachment; filename="sabla-previous-plans.json"'})
    @app.get('/forum-admin')
    def panel():return FileResponse(WEB/'forum-admin.html')
