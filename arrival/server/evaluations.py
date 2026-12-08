"""Anonymous, idempotent forum feedback. Only the organizer can retrieve responses."""
import json
import uuid
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

PATH = '/api/forum-evaluations'
FORUM_ORIGIN = 'https://customerservices2040.github.io'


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

    @app.get(PATH)
    def status():
        return {'days': [1, 2], 'accepting': True}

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
            old = db.execute('SELECT scores, comments, attendance FROM forum_evaluations WHERE day=? AND id=?',
                             (day, response_id)).fetchone()
            row = (json.dumps(scores), json.dumps(comments, ensure_ascii=False), attendance)
            if old and tuple(old) != row:
                raise HTTPException(409, 'سبق استلام هذا التقييم')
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
