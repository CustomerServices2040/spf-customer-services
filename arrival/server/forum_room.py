"""Manage the presentation room using the existing organizer session."""
import json

from fastapi import HTTPException, Request
from .core import participation_revision

KEY = 'organizer_forum_room'


def read_room(db):
    row = db.execute('SELECT value FROM settings WHERE key=?', (KEY,)).fetchone()
    return json.loads(row[0]) if row else None


DEFAULT_ROOM = '4afd88e2-80f1-4f19-825b-b3cd5bd46a3e'
PUBLIC_FORUM = 'https://customerservices2040.github.io/spf-customer-services/legacy/forum'
OPEN_KEY = 'pride_wall_accepting'

def wall_id(db):
    stored=read_room(db)
    return stored['id'] if stored else DEFAULT_ROOM

def accepting(db):
    row=db.execute('SELECT value FROM settings WHERE key=?',(OPEN_KEY,)).fetchone()
    return bool(row and row[0]=='true')

def install(app, store, auth, throttle):
    from fastapi.responses import Response
    import hashlib, io, re
    from .sabla import TABLES
    with store.db(True) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS pride_answers (
          room TEXT NOT NULL, participant TEXT NOT NULL, answer TEXT NOT NULL,
          created TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S','now','+4 hours')),
          PRIMARY KEY(room,participant))""")

    @app.get('/api/forum-room')
    @app.get('/api/admin/forum-room/status')
    def current(req:Request):
        if req.url.path.startswith('/api/admin/'):auth(req,'organizer')
        with store.db() as db:return {'id':wall_id(db),'accepting':accepting(db),'native':True,'capacity':100,'count':db.execute('SELECT COUNT(*) FROM pride_answers WHERE room=?',(wall_id(db),)).fetchone()[0]}

    @app.post('/api/admin/forum-room/start')
    def start(req:Request,body:dict):
        from uuid import uuid4
        user=auth(req,'organizer',True)
        with store.db(True) as db:
            old=read_room(db)
            if body.get('previous') not in ([wall_id(db)] if old else [None,DEFAULT_ROOM]):
                raise HTTPException(409,'تغيرت جلسة المشاركة. حدث الصفحة.')
            room={'id':str(uuid4())}
            db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)',(KEY,json.dumps(room)))
            db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)',(OPEN_KEY,'false'))
            store.audit(db,user['username'],'forum_room_start')
        return room

    @app.post('/api/admin/forum-room/control')
    def control(req: Request, body: dict):
        user=auth(req,'organizer',True)
        with store.db(True) as db:
            if wall_id(db)!=body.get('id'):raise HTTPException(409,'تغيرت جلسة المشاركة. حدث الصفحة.')
            command=body.get('command')
            if command not in ('open','close'):raise HTTPException(400,'أمر غير معروف')
            db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)',(OPEN_KEY,json.dumps(command=='open')))
            store.audit(db,user['username'],'pride_'+command)
        return {'ok':True}

    @app.get('/api/forum-pride/{room}')
    def wall(room:str,status:int=0):
        with store.db() as db:
            if room!=wall_id(db):raise HTTPException(404,'جلسة غير موجودة')
            result={'accepting':accepting(db), 'revision':participation_revision(db,'pride')}
            if not status:
                result['answers']=[{'text':r[0]} for r in db.execute('SELECT answer FROM pride_answers WHERE room=? ORDER BY rowid',(room,))]
            return result

    @app.options('/api/forum-pride/{room}')
    def preflight(room:str):
        return Response(headers={'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type'})

    @app.post('/api/forum-pride/{room}')
    def answer(room:str,req:Request,body:dict):
        throttle(req,'pride-answer',300,300)
        who,answer=body.get('participant'),body.get('text')
        if not isinstance(who,str) or not re.fullmatch(r'[0-9a-f]{48}',who) or not isinstance(answer,str) or not 1<=len(answer.strip())<=500:
            raise HTTPException(400,'اكتب إجابة من حرف واحد إلى 500 حرف')
        participant=hashlib.sha256(who.encode()).hexdigest()
        with store.db(True) as db:
            if room!=wall_id(db) or not accepting(db):raise HTTPException(409,'استقبال الإجابات مغلق حاليا')
            if body.get('revision',0)!=participation_revision(db,'pride'):
                raise HTTPException(409,'تمت تهيئة الجدار. حدث الصفحة وأعد المشاركة.')
            old=db.execute('SELECT 1 FROM pride_answers WHERE room=? AND participant=?',(room,participant)).fetchone()
            if not old and db.execute('SELECT COUNT(*) FROM pride_answers WHERE room=?',(room,)).fetchone()[0]>=100:
                raise HTTPException(409,'اكتمل عدد المشاركات المتاحة')
            db.execute('INSERT INTO pride_answers(room,participant,answer) VALUES(?,?,?) ON CONFLICT(room,participant) DO UPDATE SET answer=excluded.answer',(room,participant,answer.strip()))
        return {'received':True}

    @app.get('/api/forum-pride/{room}/qr.svg')
    def qr(room:str):
        import qrcode, qrcode.image.svg
        with store.db() as db:
            if room!=wall_id(db):raise HTTPException(404)
        stream=io.BytesIO();qrcode.make(PUBLIC_FORUM+'/join.html?room='+room+'&wall=1',image_factory=qrcode.image.svg.SvgPathImage,border=4,box_size=12).save(stream)
        return Response(stream.getvalue(),media_type='image/svg+xml')

    @app.post('/api/admin/participation-reset')
    def clear_submissions(req: Request, body: dict):
        user = auth(req, 'organizer', True)
        scope = body.get('scope')
        if scope not in ('plans', 'evaluations', 'pride', 'all') or body.get('confirmed') is not True:
            raise HTTPException(400, 'حدد المشاركات المطلوب حذفها وأكد الحذف.')
        with store.db(True) as db:
            deleted = {}
            statements = {
                'plans': ('DELETE FROM sabla_priority_plans', ()),
                'evaluations': ('DELETE FROM forum_evaluations', ()),
                'pride': ('DELETE FROM pride_answers WHERE room=?', (wall_id(db),)),
            }
            for category, (statement, args) in statements.items():
                if scope in ('all', category):
                    deleted[category] = db.execute(statement, args).rowcount
                    revision = participation_revision(db, category) + 1
                    db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)',
                               ('participation_revision_' + category, str(revision)))
            store.audit(db, user['username'], 'forum_reset_' + scope + ':' + str(sum(deleted.values())))
        return {'deleted': deleted}

    @app.get('/api/admin/participation-export/{kind}')
    def export(req:Request,kind:str):
        auth(req,'organizer')
        from openpyxl import Workbook
        from openpyxl.utils import get_column_letter
        w=Workbook();sheet=w.active
        if kind=='arrival':
            from .core import local_date
            title='حضور '+local_date();headers=['الاسم','التقسيم الإداري','المحافظة','وقت الوصول بتوقيت عمان']
            def attendance(day):
                return [[r['name'],r['division'],r['governorate'],r['arrived_at']] for r in store.roster(day) if r['arrived_at']]
            rows=attendance(local_date())
            for day in store.attendance_days():
                if day==local_date():continue
                other=w.create_sheet('حضور '+day);other.append(headers)
                for record in attendance(day):other.append(record)
        elif kind=='pride':
            title='إجابات الجدار';headers=['الإجابة','وقت المشاركة بتوقيت عمان']
            with store.db() as db:rows=[list(r) for r in db.execute('SELECT answer,created FROM pride_answers WHERE room=? ORDER BY rowid',(wall_id(db),))]
        elif kind=='final':
            from .sabla import TASK_NAMES
            title='الخطط النهائية';headers=['الطاولة','مبرر ترتيب الأولويات','تفاصيل مؤجلة','المخاطر','أثر المستجد','التوافق','نسبة توافق الترتيب','الأزواج المتوافقة','إجمالي الأزواج']
            rows=[];assign=w.create_sheet('توزيع الأعمال');assign.append(['الطاولة','اليوم','الأولوية داخل اليوم','العمل'])
            with store.db() as db:
                for key,raw in db.execute("SELECT table_id,payload FROM sabla_priority_plans WHERE phase='final' ORDER BY table_id"):
                    plan=json.loads(raw);name=TABLES[key]
                    rows.append([name,*[plan.get(k,'') for k in ('owners','deferred','risks','adaptation')],'نعم' if plan.get('consensus') else '',*[plan['facts'][k] for k in ('percent','correct','total')]])
                    for i,row in enumerate(plan.get('matrix',[]),1):
                        for j,t in enumerate(row):
                            if t:assign.append([name,i,j+1,TASK_NAMES[t-1]])
        else:raise HTTPException(404)
        sheet.title=title;sheet.append(headers)
        for row in rows:sheet.append(row)
        for tab in w:
            tab.sheet_view.rightToLeft=True;tab.freeze_panes='A2';tab.auto_filter.ref=tab.dimensions
            for col in tab.columns:
                tab.column_dimensions[get_column_letter(col[0].column)].width=min(75,max(18,max(len(str(c.value or '')) for c in col)+3))
                for c in col:
                    if isinstance(c.value,str):c.data_type='s'
        stream=io.BytesIO();w.save(stream)
        return Response(stream.getvalue(),media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',headers={'Content-Disposition':f'attachment; filename="forum-{kind}.xlsx"'})
