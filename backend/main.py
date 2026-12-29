import json, os, sqlite3, time
import xml.etree.ElementTree as ET
import httpx
from fastapi import FastAPI, HTTPException, Path
from fastapi.middleware.cors import CORSMiddleware

API = "https://api.jolpi.ca/ergast/f1"
NEWS = "https://feeds.bbci.co.uk/sport/formula1/rss.xml"
DB = "cache.db"
SEASON = Path(pattern=r"^(current|\d{4})$")

app = FastAPI(title="Sriii's F1 Dashboard")
app.add_middleware(CORSMiddleware, allow_methods=["GET"],
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:3000")],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+")

def db() -> sqlite3.Connection:
    con = sqlite3.connect(DB)
    con.execute("CREATE TABLE IF NOT EXISTS cache(url TEXT PRIMARY KEY, body TEXT, ts REAL)")
    return con

def fetch(url: str, ttl: int = 3600) -> str:
    """Return a cached response if fresh; fall back to stale data if the source fails."""
    con = db()
    try:
        row = con.execute("SELECT body, ts FROM cache WHERE url=?", (url,)).fetchone()
        if row and time.time() - row[1] < ttl:
            return row[0]
        try:
            r = httpx.get(url, timeout=10, follow_redirects=True)
            r.raise_for_status()
        except httpx.HTTPError:
            if row:
                return row[0]
            raise HTTPException(502, "Data source unavailable, try again shortly")
        with con:
            con.execute("REPLACE INTO cache VALUES(?,?,?)", (url, r.text, time.time()))
        return r.text
    finally:
        con.close()

def f1(path: str) -> dict:
    return json.loads(fetch(f"{API}/{path}/?limit=100"))["MRData"]

def races(path: str) -> list:
    return f1(path)["RaceTable"]["Races"]

@app.get("/api/{season}/standings/{kind}")
def standings(kind: str, season: str = SEASON):
    if kind not in ("driver", "constructor"):
        raise HTTPException(404, "Unknown standings type")
    lists = f1(f"{season}/{kind}standings")["StandingsTable"]["StandingsLists"]
    return lists[0][f"{kind.title()}Standings"] if lists else []

@app.get("/api/{season}/schedule")
def schedule(season: str = SEASON):
    return races(f"{season}/races")

@app.get("/api/{season}/race/{rnd}")
def race(season: str = SEASON, rnd: str = Path(pattern=r"^(last|\d{1,2})$")):
    res = races(f"{season}/{rnd}/results")
    quali = races(f"{season}/{rnd}/qualifying")
    return {"name": res[0]["raceName"] if res else None,
            "results": res[0]["Results"] if res else [],
            "qualifying": quali[0]["QualifyingResults"] if quali else []}

@app.get("/api/{season}/driver/{driver}")
def driver(season: str = SEASON, driver: str = Path(pattern=r"^[a-z0-9_-]+$")):
    rounds: dict[int, dict] = {}
    for kind, key in (("results", "Results"), ("sprint", "SprintResults")):
        for r in races(f"{season}/drivers/{driver}/{kind}"):
            n = int(r["round"])
            row = rounds.setdefault(n, {"round": n, "points": 0.0, "finish": None})
            row["points"] += float(r[key][0]["points"])
            if kind == "results":
                row["finish"] = int(r[key][0]["position"])
    total, out = 0.0, []
    for n in sorted(rounds):
        total += rounds[n]["points"]
        out.append({**rounds[n], "total": total})
    return out

@app.get("/api/news")
def news():
    root = ET.fromstring(fetch(NEWS, ttl=900))
    return [{"title": i.findtext("title"), "link": i.findtext("link")}
            for i in root.findall("./channel/item")[:8]]
