"""Anonymous, idempotent forum feedback. Only the organizer can retrieve responses."""
import json
import uuid
from io import BytesIO
from urllib.parse import quote
from .core import participation_revision
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse, Response

PATH = '/api/forum-evaluations'
FORUM_ORIGIN = 'https://customerservices2040.github.io'


DAY_COLUMNS = [
    [
        "الأهداف والتسلسل: وضوح أهداف اليوم الأول، وترابط فقراته وتسلسلها.",
        "ملاءمة الموضوعات: ارتباط الموضوعات المطروحة بأولويات العمل وطبيعة المسؤوليات القيادية.",
        "التواصل وبناء التوافق: إسهام فقرات التفاعل في تعزيز التواصل وبناء أرضية مشتركة بين القيادات.",
        "جودة الحوار: وضوح محاور النقاش، وفاعلية إدارته، وإتاحة المجال لتبادل وجهات النظر.",
        "من النقاش إلى الحلول: قدرة الجلسات على تحويل النقاشات إلى مقترحات عملية قابلة للتنفيذ والمتابعة.",
        "التنظيم: ملاءمة الوقت والمكان والتجهيزات، وتوزيع الجلسات والاستراحات.",
        "الدعم المؤسسي: وضوح ما قدّمه مسؤولو الصندوق من إجابات ودعم لاحتياجات المحافظات.",
        "التقييم العام لليوم الأول: رضاكم العام عن اليوم الأول ومدى تحقيقه أهدافه.",
        "ما مقترحاتكم لتطوير محاور النقاش أو آلية إدارتها في المرات القادمة؟"
    ],
    [
        "وضوح رحلة الملتقى: وضوح أهداف الملتقى ومراحله وما تحقق فيه، من خلال ما عُرض في اليوم الثاني.",
        "وضوح التوجهات: وضوح التوجهات المستقبلية والأولويات المؤسسية المطروحة ووضوح تعقيب الإدارة العليا وتوجيهاتها على المخرجات.",
        "جودة المخرجات: وضوح المخرجات المعروضة، وواقعيتها، وجاهزيتها للاعتماد والتنفيذ.",
        "ملاءمة المحتوى: ارتباط ما عُرض بأولويات العمل وطبيعة المسؤوليات القيادية.",
        "التواصل وتبادل الخبرات: إتاحة الملتقى فرصة للتواصل وتبادل الخبرات بين القيادات.",
        "التنظيم: ملاءمة المكان والتجهيزات، والالتزام بالوقت.",
        "الالتزام بالتطبيق: وضوح دوري في تنفيذ المخرجات ومتابعتها في محافظتي أو مديرتي/دائرتي.",
        "التقييم العام للفعالية: رضاكم العام عن الملتقى، ومدى تحقيقه أهدافه وتعزيزه تكامل الأدوار.",
        "ما أبرز ما استفدتم منه في اليوم الثاني؟",
        "ما أهم مقترح لديكم لتطوير النسخ القادمة من ملتقى «المجلس»؟"
    ]
]


def evaluation_open(db,day):
    row=db.execute('SELECT value FROM settings WHERE key=?',('evaluation_open_'+str(day),)).fetchone()
    return not row or row[0]=='true'

def install(app, store, auth, throttle):
    @app.options(PATH)
    def preflight(req: Request):
        origin = req.headers.get('origin')
        if origin != FORUM_ORIGIN:
            raise HTTPException(403)
        return JSONResponse({}, headers={
            'Access-Control-Allow-Origin': origin, 'Vary': 'Origin',
            'Access-Control-Allow-Methods': 'POST',
            'Access-Control-Allow-Headers': 'Content-Type',
        })

    @app.post('/api/admin/feedback-gate')
    def set_gate(req:Request, body:dict):
        auth(req,'organizer',True)
        day=body.get('day')
        if type(day) is not int or day not in (1,2) or type(body.get('open')) is not bool:raise HTTPException(400,'حدد اليوم وحالة الاستقبال')
        with store.db(True) as db:
            db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)',('evaluation_open_'+str(day),json.dumps(body['open'])))
        return {'open':body['open']}

    @app.get(PATH)
    def status():
        with store.db() as db:
            days=[day for day in (1,2) if evaluation_open(db,day)]
            return {'days':days,'accepting':bool(days),'revision':participation_revision(db,'evaluations')}

    @app.post(PATH)
    async def submit(req: Request):
        throttle(req, 'forum-evaluation', 600, 300)
        try:
            data = await req.json()
            response_id = str(uuid.UUID(data['id']))
            day, scores, comments = data['day'], data['scores'], data['comments']
            attendance = data.get('attendance')
            valid = (type(day) is int and day in (1, 2) and
                     isinstance(scores, list) and len(scores) == 8 and
                     all((value is None and i < 7) or
                         (type(value) is int and 0 <= value <= 10)
                         for i, value in enumerate(scores)) and
                     isinstance(comments, list) and len(comments) == day and
                     all(isinstance(x, str) and len(x) <= 2000 for x in comments) and
                     (attendance is None if day == 1 else attendance in ('both', 'second')))
        except (KeyError, ValueError, TypeError, AttributeError):
            valid = False
        if not valid:
            raise HTTPException(400, 'يرجى التحقق من الإجابات وإعادة الإرسال')
        with store.db(True) as db:
            if data.get('revision',0)!=participation_revision(db,'evaluations'):
                raise HTTPException(409,'تمت تهيئة التقييم. حدث الصفحة لتعبئة الاستمارة الجديدة.')
            old = db.execute('SELECT scores, comments, attendance FROM forum_evaluations WHERE day=? AND id=?',
                             (day, response_id)).fetchone()
            row = (json.dumps(scores), json.dumps(comments, ensure_ascii=False), attendance)
            if old and tuple(old) != row:
                raise HTTPException(409, 'سبق استلام هذا التقييم')
            if not old and not evaluation_open(db,day):raise HTTPException(409,'استقبال تقييم هذا اليوم مغلق')
            if not old:
                db.execute('INSERT INTO forum_evaluations(day,id,scores,comments,attendance) VALUES(?,?,?,?,?)',
                           (day,response_id,*row))
        return {'received': True, 'id': response_id}

    @app.get('/api/admin/forum-evaluations')
    def export(req: Request):
        auth(req, 'organizer')
        with store.db() as db:
            rows = db.execute('SELECT day,attendance,scores,comments FROM forum_evaluations ORDER BY day,rowid').fetchall()
        records = [{'day': r['day'], 'attendance': r['attendance'], 'scores': json.loads(r['scores']),
                    'comments': json.loads(r['comments'])} for r in rows]
        return JSONResponse(records, headers={'Content-Disposition': 'attachment; filename="forum-evaluations.json"'})


    @app.get('/api/admin/forum-evaluations/{day}.xlsx')
    def export_day(req: Request, day: int):
        auth(req, 'organizer')
        if day not in (1, 2):
            raise HTTPException(404)
        from openpyxl import Workbook
        from openpyxl.styles import Alignment, Font, PatternFill
        from openpyxl.utils import get_column_letter

        with store.db() as db:
            rows = db.execute(
                'SELECT attendance,scores,comments FROM forum_evaluations WHERE day=? ORDER BY rowid',
                (day,),
            ).fetchall()
        book = Workbook()
        sheet = book.active
        sheet.title = 'إجابات المشاركين'
        sheet.sheet_view.rightToLeft = True
        headers = ['رقم الرد'] + (['أيام الحضور'] if day == 2 else []) + DAY_COLUMNS[day - 1]
        sheet.append(headers)
        for number, row in enumerate(rows, 1):
            values = [number]
            if day == 2:
                values.append({'both': 'اليومان', 'second': 'اليوم الثاني فقط'}.get(row['attendance']))
            scores = json.loads(row['scores'])
            values.extend('لا ينطبق' if value is None else value for value in scores)
            values.extend(json.loads(row['comments']))
            sheet.append(values)
            for cell in sheet[sheet.max_row]:
                if isinstance(cell.value, str):
                    cell.data_type = 's'
                cell.alignment = Alignment(wrap_text=True, vertical='top', readingOrder=2)
        for index, cell in enumerate(sheet[1], 1):
            cell.font = Font(name='Arial', bold=True, color='FFFFFF')
            cell.fill = PatternFill('solid', fgColor='185760')
            cell.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center')
            sheet.column_dimensions[get_column_letter(index)].width = 15 if index == 1 else 40
        sheet.row_dimensions[1].height = 90
        sheet.freeze_panes = 'B2'
        sheet.auto_filter.ref = sheet.dimensions
        result = BytesIO()
        book.save(result)
        name = 'نتائج-تقييم-اليوم-' + ('الأول' if day == 1 else 'الثاني') + '.xlsx'
        return Response(result.getvalue(), media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        headers={'Content-Disposition': "attachment; filename*=UTF-8''" + quote(name),
                                 'Cache-Control': 'private, no-store'})
