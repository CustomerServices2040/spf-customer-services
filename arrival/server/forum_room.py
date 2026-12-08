"""Manage the presentation room using the existing organizer session."""
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request as RemoteRequest, urlopen
from uuid import UUID

from fastapi import HTTPException, Request

ROOMS = 'https://spf-governorates-forum-review.spf2040.chatgpt.site/api/rooms'
KEY = 'organizer_forum_room'


def remote(room=None, body=None):
    url = ROOMS if room is None else ROOMS + '/' + str(UUID(room['id']))
    headers = {'Content-Type': 'application/json'}
    if room:
        headers['Authorization'] = 'Bearer ' + room['token']
    request = RemoteRequest(url, data=None if body is None else json.dumps(body).encode(), headers=headers)
    try:
        with urlopen(request, timeout=8) as response:
            return json.load(response)
    except (HTTPError, URLError, TimeoutError, ValueError) as exc:
        raise HTTPException(502, 'تعذر الاتصال بخدمة جلسات الملتقى') from exc


def read_room(db):
    row = db.execute('SELECT value FROM settings WHERE key=?', (KEY,)).fetchone()
    return json.loads(row[0]) if row else None


def install(app, store, auth):
    @app.get('/api/forum-room')
    def current():
        with store.db() as db:
            room = read_room(db)
        return {'id': room['id'] if room else None}

    @app.get('/api/admin/forum-room/status')
    def status(req:Request):
        auth(req,'organizer')
        with store.db() as db:room=read_room(db)
        return {'id':room['id'] if room else None,
                'accepting':bool(remote(room).get('accepting')) if room else False}

    @app.post('/api/admin/forum-room/start')
    def start(req: Request, body: dict):
        user = auth(req, 'organizer', True)
        with store.db(True) as db:
            previous = read_room(db)
            if body.get('previous') != (previous['id'] if previous else None):
                raise HTTPException(409, 'تغيرت الجلسة الحالية. حدث الصفحة.')
            result = remote(body={})
            if not result.get('token') or not result.get('id'):
                raise HTTPException(502, 'تعذر بدء جلسة المشاركة')
            room = {'id': str(UUID(result['id'])), 'token': result['token']}
            db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)', (KEY, json.dumps(room)))
            store.audit(db, user['username'], 'forum_room_start')
        return {'id': room['id']}

    @app.post('/api/admin/forum-room/control')
    def control(req: Request, body: dict):
        auth(req, 'organizer', True)
        with store.db() as db:
            room = read_room(db)
        if not room or room['id'] != body.get('id'):
            raise HTTPException(409, 'تغيرت جلسة المشاركة. حدث الصفحة.')
        command = body.get('command')
        if command in ('open', 'close'):
            payload = {'action':'accepting', 'value':command=='open'}
        elif command in ('start','pause','restart','reset','reveal'):
            payload = {'action':'activity','command':command}
        elif command=='stage' and type(body.get('stage')) is int and 0 <= body['stage'] < 5:
            payload = {'action':'activity','command':'stage','value':body['stage']}
        else:
            raise HTTPException(400, 'أمر غير معروف')
        remote(room, payload)
        return {'ok':True}

