import io,os,secrets,tempfile,unittest,uuid
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from arrival.server.app import create_app
from arrival.server.core import Store,password_hash
from arrival.server.council import catalog
from arrival.server.evaluations import FORUM_ORIGIN

class Forum(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory();self.addCleanup(tmp.cleanup)
        self.db=tmp.name+'/db'
        env=patch.dict(os.environ,{'ARRIVAL_SECRET':secrets.token_hex(32),'COOKIE_SECURE':'false'})
        env.start();self.addCleanup(env.stop)
        self.app=create_app(self.db,demo=True)
        self.store=self.app.state.store
        self.c=TestClient(self.app);self.addCleanup(self.c.close)
        with self.store.db(True) as db:
            db.execute('insert into users values(?,?,?)',('qa',password_hash('sample_pass'),'organizer'))
        self.c.headers['x-csrf-token']=self.c.post('/api/login',json={'username':'qa','password':'sample_pass'}).json()['csrf']
    def test_local_midnight_and_export(self):
        pid=self.store.add({'name':'اختبار'})
        self.store.set_open(True,'test')
        for hour,duplicate in [(19,False),(19,True),(20,False),(21,True)]:
            with patch('arrival.server.core.now',return_value=f'2026-12-16T{hour}:30:00+00:00'):
                self.assertEqual(self.store.arrive(pid,'self','test',False)['duplicate'],duplicate)
        book=load_workbook(io.BytesIO(self.c.get('/api/admin/participation-export/arrival').content))
        for date in ('2026-12-16','2026-12-17'):
            self.assertEqual(book['حضور '+date].max_row,2)
            self.assertTrue(self.c.get('/api/admin/roster?day='+date).json()['rows'][0]['arrived_at'].startswith(date))
    def test_legacy_arrival(self):
        pid=self.store.add({'name':'تجربة'})
        with self.store.db(True) as db:
            db.execute("delete from settings where key='arrival_days_v1'")
            db.execute("insert into arrivals values(?,?,?,?,?)",(pid,'2026-12-15T21:00:00+00:00','self','test',0))
        for i in range(2):self.assertEqual(Store(self.db).roster('2026-12-16')[0]['arrived_at'][:10],'2026-12-16')
    def test_council(self):
        route='/api/forum-council'
        token=self.c.post('/api/admin/programme-start',json={}).json()['token']
        session=self.c.post(route,json={'action':'launch','token':token},headers={'Origin':FORUM_ORIGIN}).json()
        self.assertEqual(session['id'],self.c.post('/api/admin/council',json={}).json()['id'])
        url=route+'?id='+session['id']
        host={'Authorization':'Bearer '+session['key']}
        self.assertEqual(self.c.get(url).status_code,403)
        self.assertEqual(len(self.c.get(url,headers=host).json()['tables']),6)
        self.assertEqual(self.c.post(route,json={'action':'join','seat':1,'code':'bad'}).status_code,400)
        self.assertEqual({k for k, ids in catalog().items() if 'M01' in ids}, {'2','3','5'})
        def seat(k):
            key=self.c.post(route,json={'action':'join','seat':k,'code':session['codes'][k]}).json()['key']
            h={'Authorization':'Bearer '+key,'Origin':FORUM_ORIGIN}
            self.assertEqual(list(self.c.get(url,headers=h).json()['tables']),[k])
            for topic in catalog()[k]:
                item={'action':'submit','id':topic,'changes':{} if topic=='M01' else {'solution':'رد '+k},'version':0}
                res=self.c.post(url,json=item,headers=h)
                self.assertEqual(res.status_code,200)
                self.assertEqual(res.headers['access-control-allow-origin'],FORUM_ORIGIN)
            self.assertEqual(self.c.post(url,json=item,headers=h).status_code,409)
            self.assertEqual(self.c.post(url,json={'action':'approve','seat':k,'version':len(catalog()[k])},headers=host).status_code,200)
        self.assertFalse(self.c.get(route).json()['tables'])
        with ThreadPoolExecutor(max_workers=5) as pool:list(pool.map(seat,['2','3','4','5','6']))
        partial=self.c.get(route).json()
        self.assertFalse(partial['published'])
        self.assertEqual(set(partial['tables']), {'2','3','4','5','6'})
        seat('1')
        s=self.c.get(url,headers=host).json()
        self.assertEqual(self.c.post(url,headers=host,json={'action':'publish','version':s['revision']}).status_code,200)
        public=self.c.get(route).json()
        self.assertNotIn('codes',public)
        self.assertEqual(sum(len(t['entries']) for t in public['tables'].values()),41)
        new=self.c.post(url,headers=host,json={'action':'restart','version':public['revision']}).json()
        self.assertNotEqual(new['id'],session['id'])
        self.assertFalse(self.c.get(route).json()['published'])
        self.assertTrue(self.c.get(url,headers=host).json()['published'])
    def test_wall_and_live(self):
        token=self.c.post('/api/admin/programme-start',json={}).json()['token']
        spot={'day':2,'key':'map','focus':{'gov':'muscat','page':'map'},'token':token}
        self.assertTrue(self.c.post('/api/forum-programme',json=spot).json()['ok'])
        public=self.c.get('/api/forum-programme').json()
        self.assertEqual(spot['focus'],public['focus'])
        self.assertNotIn('token',public)
        room=public['gates']['room']
        self.c.post('/api/admin/forum-room/control',json={'id':room,'command':'open'})
        url='/api/forum-pride/'+room
        for i in range(101):
            self.assertEqual(self.c.post(url,json={'participant':format(i,'048x'),'text':str(i)}).status_code,200 if i<100 else 409)
        self.assertEqual(len(self.c.get(url).json()['answers']),100)
        self.assertEqual(self.c.post(url,json={'participant':'0'*48,'text':'تعديل'}).status_code,200)
