#!/usr/bin/env python3
"""
LA CADIE SPORTS  -  simple till + director dashboard
Aerobics, Basketball and Football Turf, run by one attendant on a phone.

  python server.py                 real system      http://localhost:8097
  python server.py --demo          practice copy    http://localhost:8098 (fresh example data)

Phones on the same WiFi open  http://<this computer>:8097/app   (the till)
The director opens            http://<this computer>:8097/      (the dashboard)

Only the Python standard library is used. Data lives in data/lacadie_sports.db (SQLite).
"""
import argparse
import datetime as dt
import hashlib
import json
import mimetypes
import os
import secrets
import sqlite3
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

import clientapp  # v3.5: client app, wallets, QR check-in, tickets, payment links

VERSION = "3.6.0"
HERE = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(HERE, "static")
TABLES = {"customers", "sales", "memberships", "bookings", "timers", "expenses", "notes", "users", "settings", "campaigns", "journals", "deposits", "invoices",
          "wallet", "tickets", "paylinks", "feedback", "qrcards"}  # v3.5 (qrcards v3.6): client wallets, cash point tickets, payment links, feedback (clientapp.py)
DATED = {"sales", "expenses", "deposits"}
PHOTO_MAX = 40            # La Cadie photos kept on the server (each is shrunk to about 300 KB before upload)
PHOTO_BYTES = 450 * 1024  # largest single photo the server accepts
PAY_ACCT = {"cash": "1000", "momo": "1010", "card": "1015", "bank": "1015", "wallet": "2150"}  # wallet: money already in the client's wallet
HAND, BANK = {"1000"}, {"1015", "1010"}  # cash at hand / cash at bank (mobile money and card land in the bank)
ARGS = None
LOCK = threading.RLock()
SESSIONS = {}  # token -> user dict

DEFAULT_PRICES = {
    "aerobics": {"daily": {"price": 10000, "cost": 0},
                 "packages": [{"sessions": 4, "price": 30000, "cost": 0},
                              {"sessions": 8, "price": 60000, "cost": 0},
                              {"sessions": 12, "price": 90000, "cost": 0}]},
    "basketball": {"daily": {"price": 5000, "cost": 2500}, "monthly": {"price": 20000, "cost": 10000}},
    "turf": {"evening_from": "18:00", "warn_min": 5,
             "day": {"60": {"price": 60000, "cost": 10000}, "90": {"price": 65000, "cost": 20000}, "120": {"price": 70000, "cost": 30000}},
             "evening": {"60": {"price": 70000, "cost": 20000}, "90": {"price": 75000, "cost": 30000}, "120": {"price": 80000, "cost": 40000}}},
    "venue": {"hour": {"price": 0, "cost": 0}, "half": {"price": 0, "cost": 0}, "full": {"price": 0, "cost": 0}},
    "open": "06:00", "close": "23:00",
}
DEFAULT_EXPENSE_TYPES = ["Drinking water", "Cleaning materials", "Electricity (Yaka)", "Fuel (generator / floodlights)", "Instructor allowance",
                         "Staff wages", "Sports equipment", "Repairs & maintenance", "Security", "Transport", "Airtime & data", "Printing & stationery", "Other"]
DEFAULT_OWNERS = [{"name": "Owner · MTN", "phone": "0772078604"}, {"name": "Owner · Airtel", "phone": "0700305922"}]


# ---------------------------------------------------------------- database
def db_path():
    d = os.environ.get("LCS_DATA") or os.path.join(HERE, "demo_data" if ARGS.demo else "data")
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "lacadie_sports.db")


def conn():
    c = sqlite3.connect(db_path(), timeout=15)
    c.row_factory = sqlite3.Row
    return c


def init_db():
    try:  # keep a copy of the data just before the one-time v3.3 update changes it
        with conn() as c:
            done = c.execute("SELECT v FROM meta WHERE k='mig_v330'").fetchone()
            has = c.execute("SELECT COUNT(*) FROM docs").fetchone()[0]
        if not done and has:
            make_backup("before_v3.3_update")
    except sqlite3.Error:
        pass  # a new, empty database: nothing to keep
    with conn() as c:
        c.execute("PRAGMA journal_mode=WAL")
        c.execute("CREATE TABLE IF NOT EXISTS docs (tbl TEXT, id TEXT, date TEXT, data TEXT, updated REAL, PRIMARY KEY (tbl, id))")
        c.execute("CREATE INDEX IF NOT EXISTS docs_date ON docs (tbl, date)")
        c.execute("CREATE TABLE IF NOT EXISTS secrets (user_id TEXT PRIMARY KEY, pass TEXT, pin TEXT)")
        c.execute("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)")
        c.execute("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user TEXT, created REAL)")
        st = get_doc(c, "settings", "main")
        if not st:
            st = {"id": "main", "prices": DEFAULT_PRICES, "park": "La Cadie Sports & Leisure Park"}
        changed = False  # add the newer settings to a system that is already running, keeping its prices
        for k, v in (("expense_types", DEFAULT_EXPENSE_TYPES), ("owners", DEFAULT_OWNERS), ("report_time", "21:30")):
            if k not in st:
                st[k] = v; changed = True
        if "venue" not in st.get("prices", {}):
            st.setdefault("prices", {})["venue"] = DEFAULT_PRICES["venue"]; changed = True
        if changed or not get_doc(c, "settings", "main"):
            put_doc(c, "settings", st)
        if not c.execute("SELECT v FROM meta WHERE k='mig_31days'").fetchone():
            # one-time update: memberships that end at month end now run 31 days from the day they were paid
            for m in all_docs(c, "memberships"):
                if m.get("status") == "active" and m.get("from"):
                    end31 = (dt.date.fromisoformat(m["from"]) + dt.timedelta(days=30)).isoformat()
                    if m.get("to", "") < end31:
                        m["to"] = end31
                        m["label"] = m.get("label", "").replace("Monthly membership", "31-day membership")
                        put_doc(c, "memberships", m)
            c.execute("INSERT INTO meta VALUES ('mig_31days', ?)", (dt.datetime.now().isoformat(),))
        if not c.execute("SELECT v FROM meta WHERE k='mig_v330'").fetchone():
            migrate_v330(c)
            c.execute("INSERT INTO meta VALUES ('mig_v330', ?)", (dt.datetime.now().isoformat(),))
        if not c.execute("SELECT v FROM meta WHERE k='salt'").fetchone():
            c.execute("INSERT INTO meta VALUES ('salt', ?)", (secrets.token_hex(16),))
        if not c.execute("SELECT v FROM meta WHERE k='epoch'").fetchone():
            c.execute("INSERT INTO meta VALUES ('epoch', ?)", (secrets.token_hex(6),))
        clientapp.init_db(c)


def salt():
    with conn() as c:
        return c.execute("SELECT v FROM meta WHERE k='salt'").fetchone()[0]


def hash_pass(p):
    return hashlib.pbkdf2_hmac("sha256", str(p).encode(), salt().encode(), 120000).hex()


def hash_pin(p):
    return hashlib.sha256((salt() + ":" + str(p)).encode()).hexdigest()


def put_doc(c, tbl, row):
    c.execute("INSERT OR REPLACE INTO docs (tbl, id, date, data, updated) VALUES (?,?,?,?,?)",
              (tbl, str(row["id"]), row.get("date") or "", json.dumps(row, separators=(",", ":")), time.time()))


def get_doc(c, tbl, id_):
    r = c.execute("SELECT data FROM docs WHERE tbl=? AND id=?", (tbl, str(id_))).fetchone()
    return json.loads(r[0]) if r else None


def all_docs(c, tbl, where="", params=()):
    return [json.loads(r[0]) for r in c.execute("SELECT data FROM docs WHERE tbl=? " + where, (tbl,) + tuple(params))]


def public_user(u):
    return {k: u.get(k) for k in ("id", "name", "role", "username", "active")}


def save_user(c, u):
    """Users carry secrets: the password and PIN are hashed and kept apart from the user record."""
    pw, pin = u.pop("password", None) or u.pop("pass", None), u.pop("pin", None)
    old = c.execute("SELECT pass, pin FROM secrets WHERE user_id=?", (u["id"],)).fetchone()
    hp = hash_pass(pw) if pw else (old["pass"] if old else None)
    hn = hash_pin(pin) if pin else (old["pin"] if old else None)
    if pin:
        for r in c.execute("SELECT user_id FROM secrets WHERE pin=? AND user_id<>?", (hn, u["id"])):
            raise ValueError("That PIN is already used by someone else. Choose another PIN.")
    c.execute("INSERT OR REPLACE INTO secrets VALUES (?,?,?)", (u["id"], hp, hn))
    u.setdefault("active", True)
    put_doc(c, "users", u)


def make_backup(tag):
    """A full copy of the database in data/backups (kept on the computer / PythonAnywhere)."""
    folder = os.path.join(os.path.dirname(db_path()), "backups")
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, f"lacadie_sports_{tag}_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}.db")
    src = sqlite3.connect(db_path())
    dst = sqlite3.connect(path)
    src.backup(dst)
    dst.close()
    src.close()
    return path


# ---------------------------------------------------------------- v3.3: card numbers, start dates, balances owed, invoices
CNO_START = 1001
FAC_NAMES = {"aerobics": "Aerobics Classes", "basketball": "Basketball Court", "turf": "Football Turf", "venue": "Events & Venue Hire"}


def member_end(day):
    """A membership runs 31 days: paid / started 4 Nov -> last day 4 Dec (same as LC.memberEnd)."""
    return (dt.date.fromisoformat(day) + dt.timedelta(days=30)).isoformat()


def migrate_v330(c):
    """One-time update for v3.3.0:
    1. every customer gets a card number (LC-1001, LC-1002 ...) in the order they were registered;
    2. memberships whose first day was corrected (entered late, a back-log) but whose last day was still counted from
       the day they were typed in, now run 31 days from the real first day (plus 31 days for each top-up)."""
    custs = all_docs(c, "customers")
    top = max([int(x.get("cno") or 0) for x in custs] + [CNO_START - 1])
    for cu in sorted(custs, key=lambda x: (x.get("ts") or "", (x.get("name") or "").lower())):
        if not cu.get("cno"):
            top += 1
            cu["cno"] = top
            put_doc(c, "customers", cu)
    now = dt.datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
    for m in all_docs(c, "memberships"):
        hist = m.get("history") or []
        if m.get("status") == "void" or not m.get("from") or not m.get("to"):
            continue
        first_from = next((h.get("from") for h in hist if h.get("from")), None)
        if not first_from or any("to" in h for h in hist):
            continue  # the start was never corrected, or the director already set the last day himself
        tops = m.get("topups") or []
        if m.get("sessions"):  # aerobics package: 31 days from the start, or from the last top-up if later
            old_end = max([member_end(first_from)] + [member_end(t["ts"][:10]) for t in tops if t.get("ts")])
            new_end = max([member_end(m["from"])] + [member_end(t["ts"][:10]) for t in tops if t.get("ts")])
        else:  # 31-day pass: 31 days from the start + 31 days for every top-up
            old_end = (dt.date.fromisoformat(member_end(first_from)) + dt.timedelta(days=31 * len(tops))).isoformat()
            new_end = (dt.date.fromisoformat(member_end(m["from"])) + dt.timedelta(days=31 * len(tops))).isoformat()
        if m["to"] == old_end and new_end != old_end:
            m["history"] = hist + [{"at": now, "by": "System (v3.3 update)", "to": m["to"]}]
            m["to"] = new_end
            m["fixed_v330"] = True
            if m.get("status") == "expired" and new_end >= dt.date.today().isoformat():
                m["status"] = "active"
            put_doc(c, "memberships", m)


def inv_total(i):
    sub = sum(round(float(ln.get("qty") or 0) * float(ln.get("unit") or 0)) for ln in i.get("lines") or [])
    return max(0, sub - max(0, round(float(i.get("discount") or 0))))


def open_debts(c):
    """Balances still owed: part payments (sales with "due" above the money taken) and unpaid invoices.
    Same rules as LC.computeDebts in static/core.js."""
    rows = [json.loads(r[0]) for r in c.execute(
        "SELECT data FROM docs WHERE tbl='sales' AND (data LIKE '%\"due\":%' OR data LIKE '%\"pays\":%' OR data LIKE '%\"inv_id\":%')")]
    paid_s, paid_i = {}, {}
    for s in rows:
        if s.get("status") == "void":
            continue
        if s.get("kind") == "balance" and s.get("pays"):
            paid_s[s["pays"]] = paid_s.get(s["pays"], 0) + (s.get("amount") or 0)
        if s.get("kind") == "invoice" and s.get("inv_id"):
            paid_i[s["inv_id"]] = paid_i.get(s["inv_id"], 0) + (s.get("amount") or 0)
    out = []
    for s in rows:
        if s.get("status") == "void" or s.get("kind") in ("balance", "invoice") or s.get("due") is None:
            continue
        paid = (s.get("amount") or 0) + paid_s.get(s["id"], 0)
        left = round(s["due"] - paid)
        if left > 0:
            out.append({"key": "s:" + s["id"], "src": "sale", "ref": s["id"], "no": s.get("no"), "cust_id": s.get("cust_id"), "name": s.get("name"), "phone": s.get("phone") or "",
                        "fac": s.get("fac"), "what": s.get("label"), "date": s.get("date"), "due": s["due"], "base": s.get("amount") or 0, "paid": paid, "open": left})
    for i in all_docs(c, "invoices"):
        if i.get("status") == "void":
            continue
        total = inv_total(i)
        paid = paid_i.get(i["id"], 0)
        if total - paid > 0:
            out.append({"key": "i:" + i["id"], "src": "invoice", "ref": i["id"], "no": i.get("no"), "cust_id": i.get("cust_id"), "name": i.get("name"), "phone": i.get("phone") or "",
                        "fac": i.get("fac"), "what": i.get("title") or "Invoice", "date": i.get("date"), "from": i.get("from"), "to": i.get("to"), "due": total, "paid": paid, "open": round(total - paid)})
    return sorted(out, key=lambda d: d.get("date") or "")


def pay_guard(c, row):
    """v3.4: a payment on an invoice or a balance is refused when the same payment was saved less than 2 minutes earlier
    (a screen that hangs and is clicked again), when the invoice is cancelled, or when it is more than is left on the invoice."""
    key = "inv_id" if row.get("kind") == "invoice" else "pays"
    ref = row.get(key)
    if not ref or row.get("status") == "void":
        return None
    amt = float(row.get("amount") or 0)
    try:
        t_new = dt.datetime.fromisoformat(str(row.get("ts"))[:19])
    except ValueError:
        t_new = None
    paid = 0.0
    for r in c.execute("SELECT data FROM docs WHERE tbl='sales' AND id<>? AND data LIKE ?", (str(row["id"]), "%" + ref + "%")):
        s = json.loads(r[0])
        if s.get("status") == "void" or s.get(key) != ref:
            continue
        paid += float(s.get("amount") or 0)
        if t_new and abs(float(s.get("amount") or 0) - amt) < 1 and s.get("ts"):
            try:
                gap = abs((dt.datetime.fromisoformat(str(s["ts"])[:19]) - t_new).total_seconds())
            except ValueError:
                gap = 999
            if gap <= 120:
                return ("The same payment (UGX {:,.0f}) was already saved at {} (receipt {}). It was not saved a second time. "
                        "If the customer really paid twice, wait 2 minutes and record it again.").format(amt, str(s["ts"])[11:19], s.get("no"))
    if key == "inv_id":
        inv = get_doc(c, "invoices", ref)
        if inv:
            if inv.get("status") == "void":
                return "Invoice {} is cancelled: a payment cannot be recorded on it.".format(inv.get("no"))
            total = inv_total(inv)
            if paid + amt > total + 0.5:
                return ("Invoice {} is UGX {:,.0f}, UGX {:,.0f} is already paid, so only UGX {:,.0f} is left. "
                        "This payment of UGX {:,.0f} was not saved.").format(inv.get("no"), total, paid, max(0, total - paid), amt)
    return None


def nice_day(d):
    return dt.date.fromisoformat(d).strftime("%a %d %b") if d else "?"


def next_cno(c):
    top = CNO_START - 1
    for r in c.execute("SELECT data FROM docs WHERE tbl='customers'"):
        n = json.loads(r[0]).get("cno")
        if isinstance(n, int) and n > top:
            top = n
    return top + 1


# ---------------------------------------------------------------- cash at hand and cash at bank
def cash_before(c, day):
    """Cash at hand and cash at bank from every record dated before `day`.
    Same rules as LC.flowOf in static/core.js:
      cash sale -> at hand; card / bank / mobile money sale -> bank
      expense paid from 1000 -> out of hand; paid from 1015 / 1010 -> out of the bank
      deposit (attendant banks money) -> out of hand, into the bank
      journal lines on 1000 / 1015 / 1010 move the balances (opening balances, capital, transfers)"""
    hand = bank = 0.0
    if not day or day <= "0000":
        return {"hand": 0, "bank": 0}
    for s in all_docs(c, "sales", "AND date<?", (day,)):
        if s.get("status") == "void" or not (s.get("amount") or 0) > 0:
            continue
        a = s.get("cash_acct") or PAY_ACCT.get(s.get("pay"), "1000")
        if a in HAND:
            hand += s["amount"]
        elif a in BANK:
            bank += s["amount"]
    for e in all_docs(c, "expenses", "AND date<?", (day,)):
        if e.get("status") == "void":
            continue
        a = e.get("paid_from") or "1000"
        if a in HAND:
            hand -= e.get("total") or 0
        elif a in BANK:
            bank -= e.get("total") or 0
    for d in all_docs(c, "deposits", "AND date<?", (day,)):
        if d.get("status") == "void":
            continue
        hand -= d.get("amount") or 0
        bank += d.get("amount") or 0
    for j in all_docs(c, "journals", "AND date<?", (day,)):
        if j.get("status") == "void":
            continue
        for ln in j.get("lines") or []:
            v = float(ln.get("dr") or 0) - float(ln.get("cr") or 0)
            if ln.get("acct") in HAND:
                hand += v
            elif ln.get("acct") in BANK:
                bank += v
    return {"hand": round(hand), "bank": round(bank)}


# ---------------------------------------------------------------- La Cadie photos
def photo_dir():
    d = os.path.join(os.path.dirname(db_path()), "photos")
    os.makedirs(d, exist_ok=True)
    return d


def clean_id(x):
    return "".join(ch for ch in str(x or "") if ch.isalnum())[:40]


# ---------------------------------------------------------------- month-end expiry
def month_name(ym):
    y, m = map(int, ym.split("-"))
    return dt.date(y, m, 1).strftime("%B %Y")


def run_expiry():
    today = dt.date.today().isoformat()
    with LOCK, conn() as c:
        by_day = {}
        for m in all_docs(c, "memberships"):
            if m.get("status") == "active" and m.get("to", "9999") < today:
                left = max(0, (m.get("sessions") or 0) - (m.get("used") or 0)) if m.get("sessions") else 0
                m.update(status="expired", forfeited=left, expired_on=today)
                put_doc(c, "memberships", m)
                by_day.setdefault(m.get("to"), []).append((m, left))
        for day, lst in by_day.items():
            lost = sum(x[1] for x in lst)
            names = ", ".join(f"{m['name']} ({m.get('label','')})" for m, _ in lst[:8]) + (f" and {len(lst)-8} more" if len(lst) > 8 else "")
            nice = dt.date.fromisoformat(day).strftime("%a %d %b") if day else "?"
            put_doc(c, "notes", {"id": "exp-" + str(day), "ts": dt.datetime.now().strftime("%Y-%m-%dT%H:%M:%S"), "to": "director", "kind": "expiry",
                                 "title": f"{len(lst)} membership{'s' if len(lst) > 1 else ''} expired · last day {nice}",
                                 "body": names + ". 31 days are over, balances set to zero" + (f"; {lost} unused aerobics sessions forfeited." if lost else "."), "read": False})
        # a team's invoice: 2 days before its 31 days are over, tell the director to make the next one
        soon = (dt.date.today() + dt.timedelta(days=2)).isoformat()
        for i in all_docs(c, "invoices"):
            if i.get("status") == "void" or i.get("next_id") or not i.get("to") or i["to"] > soon:
                continue
            nid = "invdue-" + i["id"]
            if get_doc(c, "notes", nid):
                continue
            put_doc(c, "notes", {"id": nid, "ts": dt.datetime.now().strftime("%Y-%m-%dT%H:%M:%S"), "to": "director", "kind": "invdue", "ref": i["id"],
                                 "title": "Invoice due · " + (i.get("name") or ""),
                                 "body": f"{i.get('no', '')} covers {nice_day(i['from'])} – {nice_day(i['to'])}. The next 31 days start {nice_day((dt.date.fromisoformat(i['to']) + dt.timedelta(days=1)).isoformat())}. Open Invoices and press Auto-generate.",
                                 "read": False})


def expiry_loop():
    while True:
        try:
            run_expiry()
        except Exception as e:  # keep the loop alive
            print("expiry check:", e)
        time.sleep(600)


# ---------------------------------------------------------------- http
class Handler(BaseHTTPRequestHandler):
    server_version = "LaCadieSports/" + VERSION

    def log_message(self, fmt, *a):
        pass

    def send_json(self, obj, code=200):
        b = json.dumps(obj, separators=(",", ":")).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def err(self, msg, code=400):
        self.send_json({"error": msg}, code)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n) or b"{}") if n else {}

    def me(self):
        tok = self.headers.get("X-Token") or ""
        if not tok:
            return None
        if tok in SESSIONS:
            return SESSIONS[tok]
        with conn() as c:  # logins survive a restart of the server
            r = c.execute("SELECT user FROM sessions WHERE token=?", (tok,)).fetchone()
        if r:
            SESSIONS[tok] = json.loads(r[0])
            return SESSIONS[tok]
        return None

    # ---- static
    def do_GET(self):
        u = urlparse(self.path)
        p = u.path
        if p.startswith("/api/"):
            return self.api_get(p, parse_qs(u.query))
        if p.startswith("/photo/"):
            pid = clean_id(p[7:].rsplit(".", 1)[0])
            full = os.path.join(photo_dir(), pid + ".jpg")
            if not pid or not os.path.isfile(full):
                self.send_response(404); self.end_headers(); return
            with open(full, "rb") as fh:
                b = fh.read()
            self.send_response(200)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Cache-Control", "public, max-age=604800")  # photos never change: phones keep them a week
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)
            return
        if p != "/" and p.endswith("/"):  # /app/ -> /app so the page finds its files
            self.send_response(301); self.send_header("Location", p.rstrip("/")); self.end_headers(); return
        routes = {"/": "dash.html", "/dash": "dash.html", "/app": "app.html", "/till": "app.html", "/start": "index.html",
                  "/client": "client.html", "/join": "client.html", "/desk": "desk.html", "/pay/done": "pay.html"}
        f = routes.get(p.rstrip("/") or "/", p.lstrip("/"))
        if p.startswith("/pay/") and p.count("/") == 2 and "." not in p:
            f = "pay.html"  # a payment link /pay/<code>
        elif p.startswith("/q/") and p.count("/") == 2 and "." not in p:
            f = "desk.html"  # a client card or ticket QR code /q/<code>
        elif p.startswith(("/pay/", "/q/")):
            f = p.split("/", 2)[2]  # files next to those pages
        full = os.path.normpath(os.path.join(STATIC, f))
        if not full.startswith(STATIC) or not os.path.isfile(full):
            self.send_response(404); self.end_headers(); return
        ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
        if full.endswith(".webmanifest"):
            ctype = "application/manifest+json"
        with open(full, "rb") as fh:
            b = fh.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype + ("; charset=utf-8" if ctype.startswith("text/") or ctype.endswith("javascript") else ""))
        self.send_header("Cache-Control", "no-store, must-revalidate")  # browsers never keep an old copy after an update
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def api_get(self, p, q):
        if clientapp.is_new(p):
            return clientapp.handle_get(self, p, q)
        if p == "/api/ping":
            with conn() as c:
                users = c.execute("SELECT COUNT(*) FROM docs WHERE tbl='users'").fetchone()[0]
                sales = c.execute("SELECT COUNT(*) FROM docs WHERE tbl='sales'").fetchone()[0]
                epoch = c.execute("SELECT v FROM meta WHERE k='epoch'").fetchone()[0]
            return self.send_json({"app": "lacadie-sports", "version": VERSION, "demo": ARGS.demo, "empty": users == 0 and sales == 0, "setup": users == 0, "lan": lan_ips(), "port": ARGS.port, "epoch": epoch})
        if p == "/api/backup":
            u = self.me()
            if not u or u["role"] != "director":
                return self.err("Only the director can download a backup.", 403)
            path = make_backup("download")
            with open(path, "rb") as fh:
                data = fh.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Disposition", 'attachment; filename="' + os.path.basename(path) + '"')
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if p == "/api/load":
            u = self.me()
            if not u:
                return self.err("Please log in again.", 401)
            run_expiry()
            f = (q.get("from") or ["0000"])[0]
            t = (q.get("to") or ["9999"])[0]
            yday = (dt.date.today() - dt.timedelta(days=1)).isoformat()
            with conn() as c:
                out = {
                    "settings": get_doc(c, "settings", "main"),
                    "users": [public_user(x) for x in all_docs(c, "users")],
                    "customers": all_docs(c, "customers"),
                    "memberships": all_docs(c, "memberships"),
                    "bookings": all_docs(c, "bookings"),
                    "sales": all_docs(c, "sales", "AND date>=? AND date<=? ORDER BY date", (f, t)),
                    "expenses": all_docs(c, "expenses", "AND date>=? AND date<=?", (f, t)),
                    "timers": [x for x in all_docs(c, "timers") if x.get("status") == "running" or x.get("date", "") >= yday],
                    "notes": sorted(all_docs(c, "notes"), key=lambda n: n.get("ts", ""))[-200:],
                    "campaigns": sorted(all_docs(c, "campaigns"), key=lambda n: n.get("ts", ""))[-100:],
                    "journals": all_docs(c, "journals", "AND date>=? AND date<=?", (f, t)),
                    "deposits": all_docs(c, "deposits", "AND date>=? AND date<=?", (f, t)),
                    "invoices": all_docs(c, "invoices"),
                    "debts": open_debts(c),
                    "photos": sorted(all_docs(c, "photos"), key=lambda n: n.get("ts", ""), reverse=True),
                    "cash_from": f,
                    "cash_bf": cash_before(c, f),
                    "demo": ARGS.demo,
                }
                out.update(clientapp.load_extra(c, f))
            out["sales"].sort(key=lambda s: s.get("ts", ""))
            return self.send_json(out)
        return self.err("Unknown address", 404)

    def do_POST(self):
        p = urlparse(self.path).path
        try:
            b = self.body()
        except Exception:
            return self.err("The request could not be read.")
        try:
            if clientapp.is_new(p):
                return clientapp.handle_post(self, p, b)
            if p == "/api/login":
                return self.login(b)
            if p == "/api/setup":
                return self.first_setup(b)
            if p == "/api/import":
                return self.import_demo(b)
            if p == "/api/put":
                return self.put(b)
            if p == "/api/reset":
                return self.reset(b)
            if p == "/api/snapshot":
                return self.snapshot(b)
            if p == "/api/photo":
                return self.photo_add(b)
            if p == "/api/photo_del":
                return self.photo_del(b)
        except ValueError as e:
            return self.err(str(e))
        return self.err("Unknown address", 404)

    do_PUT = do_POST  # MTN MoMo may call back with PUT

    def login(self, b):
        with conn() as c:
            uid = None
            if b.get("pin"):
                r = c.execute("SELECT user_id FROM secrets WHERE pin=?", (hash_pin(b["pin"]),)).fetchone()
                uid = r and r[0]
            else:
                name = str(b.get("username", "")).strip().lower()
                for u in all_docs(c, "users"):
                    if (u.get("username") or "").lower() == name:
                        r = c.execute("SELECT pass FROM secrets WHERE user_id=?", (u["id"],)).fetchone()
                        if r and r[0] and r[0] == hash_pass(b.get("password", "")):
                            uid = u["id"]
            u = get_doc(c, "users", uid) if uid else None
        if not u or u.get("active") is False:
            return self.err("That PIN is not right." if b.get("pin") else "Username or password is not right.", 403)
        tok = secrets.token_urlsafe(24)
        SESSIONS[tok] = public_user(u)
        with conn() as c:
            c.execute("INSERT INTO sessions VALUES (?,?,?)", (tok, json.dumps(public_user(u)), time.time()))
        return self.send_json({"token": tok, "user": public_user(u)})

    def snapshot(self, b):
        """A backup copy before an Excel import (director or accountant)."""
        u = self.me()
        if not u or u["role"] not in ("director", "accountant"):
            return self.err("Only the director or the accountant can import.", 403)
        tag = "".join(ch for ch in str(b.get("reason") or "before_import") if ch.isalnum() or ch == "_")[:30] or "snapshot"
        return self.send_json({"ok": True, "backup": os.path.basename(make_backup(tag))})

    def reset(self, b):
        """Start fresh: the director deletes the practice records. A backup copy is saved first."""
        u = self.me()
        if not u or u["role"] != "director":
            return self.err("Only the director can delete data.", 403)
        if str(b.get("confirm", "")).strip().upper() != "DELETE":
            return self.err("Type the word DELETE to confirm.")
        with conn() as c:
            r = c.execute("SELECT pass FROM secrets WHERE user_id=?", (u["id"],)).fetchone()
        if not r or r[0] != hash_pass(b.get("password", "")):
            return self.err("That password is not right.", 403)
        backup = make_backup("before_reset")
        tables = ["sales", "memberships", "bookings", "timers", "expenses", "notes", "campaigns", "journals", "deposits", "invoices",
                  "wallet", "tickets", "paylinks", "feedback"]  # printed QR cards are kept: they are on paper
        if b.get("customers", True):
            tables.append("customers")
        counts = {}
        with LOCK, conn() as c:
            for t in tables:
                counts[t] = c.execute("DELETE FROM docs WHERE tbl=?", (t,)).rowcount
            if b.get("staff"):
                counts["staff"] = c.execute("DELETE FROM docs WHERE tbl='users' AND id<>?", (u["id"],)).rowcount
                c.execute("DELETE FROM secrets WHERE user_id<>?", (u["id"],))
            tok = self.headers.get("X-Token") or ""
            c.execute("DELETE FROM sessions WHERE token<>?", (tok,))  # everyone else logs in again
            if b.get("customers", True):
                c.execute("DELETE FROM client_auth")
                c.execute("DELETE FROM client_sessions")
            c.execute("UPDATE meta SET v=? WHERE k='epoch'", (secrets.token_hex(6),))  # phones drop old unsent entries
        for k in list(SESSIONS):
            if k != (self.headers.get("X-Token") or ""):
                SESSIONS.pop(k, None)
        return self.send_json({"ok": True, "deleted": counts, "backup": os.path.basename(backup)})

    def photo_add(self, b):
        """Add one La Cadie photo (director or accountant). The browser has already shrunk it to about 300 KB."""
        import base64
        u = self.me()
        if not u or u["role"] not in ("director", "accountant"):
            return self.err("Only the director or the accountant can add photos.", 403)
        data = str(b.get("data") or "")
        if "," in data[:60]:
            data = data.split(",", 1)[1]
        try:
            raw = base64.b64decode(data, validate=False)
        except Exception:
            raise ValueError("That photo could not be read.")
        if raw[:3] != b"\xff\xd8\xff":
            raise ValueError("Only JPEG photos can be saved. Choose a photo (jpg, png or heic shrinks to JPEG by itself).")
        if len(raw) > PHOTO_BYTES:
            raise ValueError("That photo is too big after shrinking (%d KB). The limit is %d KB." % (len(raw) // 1024, PHOTO_BYTES // 1024))
        with LOCK, conn() as c:
            have = c.execute("SELECT COUNT(*) FROM docs WHERE tbl='photos'").fetchone()[0]
            if have >= PHOTO_MAX:
                raise ValueError("The gallery is full (%d photos). Delete an old photo first, so the server stays fast." % PHOTO_MAX)
            pid = "p" + secrets.token_hex(6)
            with open(os.path.join(photo_dir(), pid + ".jpg"), "wb") as fh:
                fh.write(raw)
            doc = {"id": pid, "ts": dt.datetime.now().strftime("%Y-%m-%dT%H:%M:%S"), "by": u["name"], "caption": str(b.get("caption") or "")[:120],
                   "tag": str(b.get("tag") or "")[:40], "w": int(b.get("w") or 0), "h": int(b.get("h") or 0), "size": len(raw), "url": "photo/" + pid + ".jpg"}
            put_doc(c, "photos", doc)
        return self.send_json({"ok": True, "photo": doc})

    def photo_del(self, b):
        u = self.me()
        if not u or u["role"] not in ("director", "accountant"):
            return self.err("Only the director or the accountant can delete photos.", 403)
        pid = clean_id(b.get("id"))
        with LOCK, conn() as c:
            c.execute("DELETE FROM docs WHERE tbl='photos' AND id=?", (pid,))
        try:
            os.remove(os.path.join(photo_dir(), pid + ".jpg"))
        except OSError:
            pass
        return self.send_json({"ok": True})

    def first_setup(self, b):
        with LOCK, conn() as c:
            if c.execute("SELECT COUNT(*) FROM docs WHERE tbl='users'").fetchone()[0]:
                return self.err("The director's account already exists. Log in instead.", 403)
            if not b.get("username") or len(str(b.get("password", ""))) < 6:
                raise ValueError("Choose a username and a password of at least 6 characters.")
            save_user(c, {"id": "u" + secrets.token_hex(4), "name": b.get("name") or "Director", "role": "director",
                          "username": b["username"].strip(), "password": b["password"], "pin": b.get("pin") or None})
        return self.login({"username": b["username"], "password": b["password"]})

    def import_demo(self, b):
        if not ARGS.demo:
            return self.err("Example data can only be loaded into the practice copy.", 403)
        with LOCK, conn() as c:
            if c.execute("SELECT COUNT(*) FROM docs WHERE tbl IN ('users','sales')").fetchone()[0]:
                return self.send_json({"ok": True, "skipped": True})
            for u in b.get("users", []):
                save_user(c, dict(u))
            if b.get("settings"):
                put_doc(c, "settings", b["settings"])
            for t in ("customers", "sales", "memberships", "bookings", "timers", "expenses", "notes", "campaigns", "journals", "deposits", "invoices",
                      "wallet", "tickets", "paylinks", "feedback", "qrcards"):
                for r in b.get(t, []):
                    put_doc(c, t, r)
            clientapp.seed_auth(c, b.get("client_auth"))
        return self.send_json({"ok": True})

    def put(self, b):
        u = self.me()
        if not u:
            return self.err("Please log in again.", 401)
        director = u["role"] == "director"
        writes = b.get("writes") or []
        assigned = {}
        with LOCK, conn() as c:
            for tbl, row in writes:
                if tbl not in TABLES or not isinstance(row, dict) or not row.get("id"):
                    raise ValueError("Something in this save is not valid.")
                if tbl in ("settings", "users") and not director:
                    return self.err("Only the director can change prices and staff.", 403)
                old = get_doc(c, tbl, row["id"])
                if tbl == "users":
                    save_user(c, dict(old or {}, **row))
                    continue
                why = clientapp.guard_put(c, u, tbl, old, row)
                if why:
                    return self.err(why, 403)
                if tbl == "sales":
                    if old and not director:
                        return self.err("Only the director can change a recorded sale.", 403)
                    if not old and row.get("kind") in ("invoice", "balance"):
                        why = pay_guard(c, row)
                        if why:
                            return self.err(why, 409)
                    if not old and not director and ((row.get("discount") or 0) > 0 or row.get("custom")):
                        row["status"] = "pending"  # a discount or a custom turf price always waits for the director
                if tbl == "expenses" and old and not director and not (u["role"] == "accountant" and old.get("by") == u["name"]):
                    return self.err("Only the director can change an expense that is already saved.", 403)
                if tbl == "journals":
                    if u["role"] not in ("director", "accountant"):
                        return self.err("Only the accountant or the director can post journal entries.", 403)
                    if old and not director and old.get("by") != u["name"]:
                        return self.err("Only the director can change another person's journal entry.", 403)
                    if sum(float(l.get("dr") or 0) for l in row.get("lines", [])) != sum(float(l.get("cr") or 0) for l in row.get("lines", [])):
                        raise ValueError("The journal does not balance: debits must equal credits.")
                if tbl == "deposits":
                    if old and u["role"] not in ("director", "accountant"):
                        return self.err("Only the director or the accountant can change a deposit that is already saved.", 403)
                    if not (float(row.get("amount") or (old or {}).get("amount") or 0) > 0):
                        raise ValueError("Type the amount that was banked.")
                if tbl == "invoices" and u["role"] not in ("director", "accountant"):
                    return self.err("Only the director or the accountant can make or change an invoice.", 403)
                if tbl == "customers":
                    if not director:
                        row.pop("rate", None)
                        if old and old.get("rate"):
                            row["rate"] = old["rate"]
                    # card numbers are given here, so two phones never hand out the same number; once given it never changes
                    if old and old.get("cno"):
                        row["cno"] = old["cno"]
                    else:
                        n = row.get("cno")
                        taken = isinstance(n, int) and c.execute("SELECT 1 FROM docs WHERE tbl='customers' AND id<>? AND data LIKE ?", (row["id"], '%"cno":' + str(n) + ',%')).fetchone()
                        taken = taken or (isinstance(n, int) and c.execute("SELECT 1 FROM docs WHERE tbl='customers' AND id<>? AND data LIKE ?", (row["id"], '%"cno":' + str(n) + '}')).fetchone())
                        if not isinstance(n, int) or n < CNO_START or taken:
                            row["cno"] = next_cno(c)
                        assigned[row["id"]] = row["cno"]
                put_doc(c, tbl, dict(old or {}, **row))
        return self.send_json({"ok": True, "cno": assigned})


clientapp.S = sys.modules[__name__]  # clientapp uses this module's database helpers


def lan_ips():
    import socket
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ips.add(s.getsockname()[0])
        s.close()
    except Exception:
        pass
    try:
        for i in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ips.add(i[4][0])
    except Exception:
        pass
    return [i for i in ips if not i.startswith("127.")]


def main():
    global ARGS
    ap = argparse.ArgumentParser()
    ap.add_argument("--demo", action="store_true", help="practice copy with example data")
    ap.add_argument("--port", type=int, default=0)
    ap.add_argument("--host", default="0.0.0.0")
    ap.add_argument("--open", action="store_true", help="open the dashboard in the browser")
    ARGS = ap.parse_args()
    if not ARGS.port:
        ARGS.port = 8098 if ARGS.demo else 8097
    if ARGS.demo:
        p = os.environ.get("LCS_DATA") or os.path.join(HERE, "demo_data")
        dbf = os.path.join(p, "lacadie_sports.db")
        for x in (dbf, dbf + "-wal", dbf + "-shm"):
            if os.path.exists(x):
                os.remove(x)
    init_db()
    threading.Thread(target=expiry_loop, daemon=True).start()
    try:
        srv = ThreadingHTTPServer((ARGS.host, ARGS.port), Handler)
    except OSError:
        print()
        print(f"  La Cadie Sports is ALREADY RUNNING on port {ARGS.port} (maybe an older copy).")
        print("  Close every black 'La Cadie Sports' window (or restart the computer), then start again.")
        print("  To update, run INSTALL_LA_CADIE_SPORTS as administrator: it stops the old copy for you.")
        print()
        sys.exit(1)
    print(f"La Cadie Sports {VERSION} {'PRACTICE COPY ' if ARGS.demo else ''}is running. Keep this window open.")
    print(f"  Dashboard on this computer:  http://localhost:{ARGS.port}/")
    ips = sorted(lan_ips(), key=lambda i: (0 if i.startswith("192.168.") else 1 if i.startswith("172.") else 2, i))
    for n, ip in enumerate(ips):
        if n == 1:
            print("  Other addresses of this computer (often a VPN: phones usually cannot use these):")
        print(f"  Attendant phone (same WiFi): http://{ip}:{ARGS.port}/app      Director: http://{ip}:{ARGS.port}/")
        print(f"  Client app (same WiFi):      http://{ip}:{ARGS.port}/client    Desk / check-in: http://{ip}:{ARGS.port}/desk")
    if len(ips) > 1:
        print("  Phone cannot connect? Use the first address, switch off any VPN, and allow Python in the Windows firewall.")
    print(f"  Data: {db_path()}")
    if ARGS.open:
        import webbrowser
        threading.Timer(1.2, lambda: webbrowser.open(f"http://localhost:{ARGS.port}/")).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
