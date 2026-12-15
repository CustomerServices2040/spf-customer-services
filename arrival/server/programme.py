"""Share the organizer's current agenda slot without exposing organizer access."""
import asyncio
import hashlib
import json
import secrets
from fastapi.responses import StreamingResponse
from starlette.concurrency import run_in_threadpool
from .council import status
import time
from fastapi import HTTPException, Request

KEY = 'programme_broadcast_v1'


def install(app, store, auth):
    def load(db):
        row = db.execute('SELECT value FROM settings WHERE key=?', (KEY,)).fetchone()
        return json.loads(row[0]) if row else {}

    def save(db, state):
        db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)', (KEY, json.dumps(state)))

    @app.post('/api/admin/programme-start')
    async def start(req: Request):
        auth(req, 'organizer', True)
        token = secrets.token_urlsafe(32)
        with store.db(True) as db:
            save(db, {'digest': hashlib.sha256(token.encode()).hexdigest(),
                      'expires': time.time() + 12 * 3600})
        changed.set()
        return {'token': token}

    def snapshot():
        with store.db() as db:
            state = load(db)
            gates = status(db)
        if time.time() - state.get('updated', 0) > 120 or time.time() >= state.get('expires', 0):
            return {'live': False, 'gates':gates}
        return {'live': True, 'day': state['day'], 'key': state['key'], 'focus':state.get('focus',{}), 'gates':gates}

    # One shared read per change, irrespective of the number of phones.
    # Only the existing public projection can enter the stream.
    subscribers = set()
    joining = set()
    changed = asyncio.Event()
    pump = None

    async def distribute():
        previous = None
        last_sent = 0
        while subscribers:
            changed.clear()
            try:
                data = json.dumps(await run_in_threadpool(snapshot), separators=(',', ':'))
            except Exception:
                await asyncio.sleep(1)
                continue
            now = time.monotonic()
            if data != previous or now - last_sent >= 6:
                for queue in subscribers:
                    if queue.full():
                        queue.get_nowait()
                    queue.put_nowait(data)
                previous, last_sent = data, now
            else:
                for queue in subscribers:
                    if queue in joining and queue.empty():
                        queue.put_nowait(data)
            try:
                await asyncio.wait_for(changed.wait(), timeout=2)
            except asyncio.TimeoutError:
                pass

    async def events():
        nonlocal pump
        queue = asyncio.Queue(maxsize=1)
        joining.add(queue)
        subscribers.add(queue)
        changed.set()
        if pump is None or pump.done():
            pump = asyncio.create_task(distribute())
        try:
            while True:
                data = await queue.get()
                joining.discard(queue)
                yield 'data: ' + data + '\n\n'
        finally:
            joining.discard(queue)
            subscribers.discard(queue)
            if not subscribers:
                changed.set()

    @app.get('/api/forum-programme')
    async def current(stream: bool = False):
        if stream:
            return StreamingResponse(events(), media_type='text/event-stream',
                                     headers={'X-Accel-Buffering': 'no'})
        return await run_in_threadpool(snapshot)

    @app.post('/api/forum-programme')
    async def publish(req: Request):
        import re
        try:
            body = await req.json()
        except ValueError:
            raise HTTPException(400, 'طلب غير صالح')
        if not isinstance(body, dict) or type(body.get('day')) is not int or body['day'] not in (1, 2) or not re.fullmatch('[a-z-]{1,24}', str(body.get('key', ''))):
            raise HTTPException(400, 'فقرة غير صالحة')
        digest = hashlib.sha256(str(body.get('token', '')).encode()).hexdigest()
        with store.db(True) as db:
            state = load(db)
            if state.get('expires', 0) <= time.time() or not secrets.compare_digest(digest, state.get('digest', '')):
                raise HTTPException(403, 'انتهت جلسة البث')
            focus=body.get('focus',{})
            if not isinstance(focus,dict):focus={}
            allowed={'page','gov','axis','topic','seat','slide','tab','media'}
            focus={k:v for k,v in focus.items() if k in allowed and isinstance(v,str) and re.fullmatch('[a-zA-Z0-9_-]{1,40}',v)}
            state.update(focus=focus,day=body['day'], key=body['key'], updated=time.time())
            save(db, state)
        changed.set()
        return {'ok': True}
