import json
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from arrival.tests import test_arrival as fixture_module
import unittest

class SablaOperations(unittest.TestCase):
    def setUp(self):
        self.host=fixture_module.ArrivalTests()
        self.host.setUp()
        self.addCleanup(self.host.tearDown)
        self.host.login()
        self.client=self.host.c
        self.command('open-final')
        self.plan=dict(table=0,phase='final',matrix=[[1,2,3,0],[4,5,0,0],[6,7,8,0],[0]*4,[0]*4],decision='ready',consensus=True,owners='منسق التشغيل',risks='تأخر الاختبار',editKey=uuid.uuid4().hex,requestId=uuid.uuid4().hex)
    def command(self,a):
        return self.client.post('/api/admin/sabla',json={'action':a})
    def submit(self,**changes):
        return self.client.post('/api/forum-sabla',json={**self.plan,**changes})
    def test_six_tables_lock_and_summary(self):
        with ThreadPoolExecutor(max_workers=6) as pool:
            self.assertEqual(list(pool.map(lambda i:self.submit(table=i).status_code,range(6))),[200]*6)
        self.command('lock')
        result=self.client.get('/api/forum-sabla').json()['results']
        self.assertEqual((result['total'],result['ready']),(6,6))
        self.assertEqual(self.submit(requestId='another',revision=1,owners='تعديل').status_code,409)
        self.command('unlock');self.assertNotIn('results',self.client.get('/api/forum-sabla').json())
    def test_duplicate_revision_and_ownership(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(list(pool.map(lambda _:self.submit().json()['revision'],range(2))),[1,1])
        self.assertEqual(self.submit(editKey=uuid.uuid4().hex).status_code,409)
        self.assertEqual(self.submit(owners='تعديل',requestId='r2').status_code,409)
        self.assertEqual(self.submit(owners='تعديل',requestId='r2',revision=1).json()['revision'],2)
    def test_expiry_extend_and_reopen(self):
        self.submit()
        with self.host.s.db(True) as db:
            s=json.loads(db.execute('SELECT payload FROM sabla_state').fetchone()[0])
            s.update(end=time.time()-1,running=True)
            db.execute('UPDATE sabla_state SET payload=?',(json.dumps(s),))
        self.assertFalse(self.client.get('/api/forum-sabla').json()['finalOpen'])
        self.assertEqual(self.submit(table=1).status_code,409)
        self.assertEqual(self.submit().json()['revision'],1)
        self.assertEqual(self.command('extend').json()['remaining'],300)
        self.command('start');self.command('open-final')
        self.assertEqual(self.submit(table=1).status_code,200)
    def test_incomplete_conflicting_and_escalation(self):
        m=[[0]*4 for _ in range(5)]
        self.assertEqual(self.submit(matrix=m).status_code,400)
        m[0][:2]=[1,1]
        self.assertEqual(self.submit(matrix=m,decision='escalate').status_code,400)
        m[0][:2]=[4,0]
        self.assertEqual(self.submit(matrix=m,decision='escalate').status_code,400)
        m[0][:2]=[1,0]
        self.assertEqual(self.submit(matrix=m,decision='escalate').status_code,200)
