"""Run only against a fresh, disposable Compose test database."""
import json, os, time
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

base = "http://127.0.0.1:8790/"
staff, reporter = os.environ["STAFF_KEY"], os.environ["REPORTER_KEY"]

def post(path, key, data=None, expected=200):
    req = Request(base+"api/"+path, json.dumps(data or {}).encode(),
                  {"X-Campus-Key":key, "Content-Type":"application/json"})
    try:
        with urlopen(req, timeout=10) as response:
            assert response.status == expected
            return json.load(response)
    except HTTPError as exc:
        if exc.code != expected:
            raise

for i in range(50):
    try:
        board = post("board", reporter)
        break
    except (URLError, ConnectionError):
        if i == 49:
            raise
        time.sleep(2)
assert board == {"role":"Reporter","rows":[]}
with urlopen(base) as page:
    assert "?team" in page.url and b"CampusResolve" in page.read()
post("board","wrong",expected=403)
data = dict(title="Wifi down",detail="No connection",location="Lab",
            category="IT & network",priority="Routine",photo="",hash="",audio="")
post("report",reporter,dict(data,title=" "),400)
ticket = post("report",reporter,data)
def change(key, version, action, expected=200):
    return post("change",key,dict(id=ticket["id"],version=version,action=action,
                priority="Priority",note="Checked",photo="",audio=""),expected)
change(reporter,1,"Start",403)
assert change(reporter,1,"Link report")["priority"]=="Priority"
change(staff,1,"Start",409)
assert change(staff,2,"Start")["status"]=="In progress"
assert change(staff,3,"Submit repair")["status"]=="Verify"
change(staff,4,"Confirm fix",403)
assert change(reporter,4,"Confirm fix")["status"]=="Resolved"
assert len(post("board",staff)["rows"][0]["history"])==5
assert change(reporter,5,"Reopen")["status"]=="Open"
result = post("forecast",staff)
assert result==[dict(category=data["category"],total=1,weekly=0.2,inspect=False)]
assert post("forecast",reporter)==result
print("Passed role, persistence, version, verification, reopening and forecast checks")
