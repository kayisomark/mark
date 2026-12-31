"""
LA CADIE SPORTS v3.5 - the client app, client wallets, QR check-in, cash point tickets, payment links and feedback.

Everything here is added on top of server.py (it keeps working exactly as before). server.py hands every new address
to handle_get / handle_post below.

  Client app        /client          clients sign up with their phone and a 4-digit PIN, top up, book, pay, send feedback
  Payment link      /pay/<code>      the director shares a link: the client types a phone number and approves on the phone
  QR landing        /q/<code>        a client card or a cash point ticket, scanned with the attendant's phone camera
  Desk              /desk            check in by QR or name, cash point tickets, cash top-ups

Money (double entry, same rules as accounts.js):
  top-up            Dr 1010 Mobile money (or 1000 cash)   Cr 2150 Client wallets      (a journal written automatically)
  wallet sale       Dr 2150 Client wallets                Cr 4000 Sales               (a sale with pay "wallet")
  refund            Dr 2150 Client wallets                Cr 1000 / 1010
So money in a wallet is not income until the client uses it, and the cash book never counts it twice.

How a payment is collected depends on the "pay mode" the director sets on the Client app page:
  demo      the PIN box is simulated on the screen (practice copy, nothing is paid)
  manual    free, works today: the client sends MoMo to the owner's number and types the transaction ID; the office confirms
  mtn       MTN MoMo Collection API: a PIN prompt pops up on the client's phone, the system marks it paid by itself
  pesapal   Pesapal checkout page: MTN, Airtel, Visa/Mastercard; Pesapal tells the system when it is paid
"""
import base64
import smtplib
import ssl
import threading
import datetime as dt
import json
import secrets
import time
import urllib.error
import urllib.request
import uuid

S = None  # the server module (server.py sets this)

TABLES = {"wallet", "tickets", "paylinks", "feedback", "qrcards"}  # qrcards: v3.6 reusable printed QR cards for the cash point
WALLET_ACCT = "2150"
ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I: easy to read out and type
FAILS = {}  # phone -> [count, first failure time]  (5 wrong PINs = wait 10 minutes)
TOKENS = {}  # payment provider access tokens
FB_CATS = {"turf": "Football Turf", "basketball": "Basketball Court", "aerobics": "Aerobics Classes", "venue": "Events & Venue",
           "payments": "Payments & wallet", "staff": "Staff & service", "clean": "Cleanliness & toilets", "security": "Security & parking", "other": "Other"}
FB_KINDS = {"complaint": "Complaint", "feedback": "Feedback", "idea": "Suggestion", "praise": "Praise"}
MAX_TOPUP = 5000000  # Pesapal and MoMo limit per payment


# ---------------------------------------------------------------- small helpers
def now():
    return dt.datetime.now().strftime("%Y-%m-%dT%H:%M:%S")


def today():
    return dt.date.today().isoformat()


def code(n):
    return "".join(secrets.choice(ALPH) for _ in range(n))


def norm_phone(p):
    d = "".join(ch for ch in str(p or "") if ch.isdigit())
    if d.startswith("256"):
        d = "0" + d[3:]
    elif len(d) == 9:
        d = "0" + d
    return d


def ok_phone(p):
    return len(p) == 10 and p.startswith("07")


def msisdn(p):
    return "256" + norm_phone(p)[1:]


def money(n):
    return "UGX {:,.0f}".format(n or 0)


def init_db(c):
    c.execute("CREATE TABLE IF NOT EXISTS client_auth (cust_id TEXT PRIMARY KEY, phone TEXT, pin TEXT, created REAL)")
    c.execute("CREATE INDEX IF NOT EXISTS client_auth_phone ON client_auth (phone)")
    c.execute("CREATE TABLE IF NOT EXISTS client_sessions (token TEXT PRIMARY KEY, cust_id TEXT, created REAL)")


def seed_auth(c, rows):
    """Practice copy only: example clients who already use the app (phone + PIN)."""
    for r in rows or []:
        c.execute("INSERT OR REPLACE INTO client_auth VALUES (?,?,?,?)", (r["cust_id"], norm_phone(r["phone"]), S.hash_pin("c:" + str(r["pin"])), time.time()))


def app_clients(c):
    return [r[0] for r in c.execute("SELECT cust_id FROM client_auth")]


# ---------------------------------------------------------------- payment settings (secrets never leave the server)
def pay_cfg(c):
    r = c.execute("SELECT v FROM meta WHERE k='pay_cfg'").fetchone()
    cfg = json.loads(r[0]) if r else {}
    cfg.setdefault("mode", "demo" if S.ARGS.demo else "manual")
    cfg.setdefault("owner_momo", "0777727332")
    cfg.setdefault("owner_name", "La Cadie Sports & Leisure Park")
    cfg.setdefault("public_url", "")
    cfg.setdefault("mtn", {})
    cfg.setdefault("pesapal", {})
    for k, v in (("env", "sandbox"), ("user", ""), ("key", ""), ("sub", ""), ("base", ""), ("target", ""), ("currency", "")):
        cfg["mtn"].setdefault(k, v)
    for k, v in (("env", "sandbox"), ("key", ""), ("secret", ""), ("ipn_id", ""), ("base", "")):
        cfg["pesapal"].setdefault(k, v)
    return cfg


def save_cfg(c, cfg):
    c.execute("INSERT OR REPLACE INTO meta VALUES ('pay_cfg', ?)", (json.dumps(cfg),))


def public_cfg(cfg):
    return {"mode": cfg["mode"], "owner_momo": cfg["owner_momo"], "owner_name": cfg["owner_name"],
            "mtn_env": cfg["mtn"]["env"], "pesapal_env": cfg["pesapal"]["env"]}


def masked_cfg(cfg):
    out = json.loads(json.dumps(cfg))
    for grp, keys in (("mtn", ("key",)), ("pesapal", ("secret",))):
        for k in keys:
            v = out[grp].get(k) or ""
            out[grp][k] = ("•" * 8 + v[-4:]) if v else ""
    return out


def base_url(h, cfg):
    if cfg.get("public_url"):
        return cfg["public_url"].rstrip("/")
    proto = (h.headers.get("X-Forwarded-Proto") or "").split(",")[0].strip() or ("https" if "pythonanywhere" in (h.headers.get("Host") or "") else "http")
    return proto + "://" + (h.headers.get("Host") or "localhost")


# ---------------------------------------------------------------- wallets
def wallet_of(c, cust_id):
    return [w for w in S.all_docs(c, "wallet", "AND data LIKE ?", ('%"cust_id":"' + str(cust_id) + '"%',)) if w.get("cust_id") == cust_id]


def balance(rows):
    """Money in the wallet now (top-ups minus what was used, refunded or is held for a booking)."""
    return round(sum(w.get("amount") or 0 for w in rows if w.get("status") == "done"))


def held(rows):
    return round(-sum(w.get("amount") or 0 for w in rows if w.get("status") == "done" and w.get("kind") == "hold"))


def topup_journal(c, w):
    """Dr cash / mobile money, Cr 2150 Client wallets. Written once per top-up (same id every time)."""
    acct = "1000" if w.get("method") == "cash" else "1010"
    amt = round(w.get("amount") or 0)
    S.put_doc(c, "journals", {"id": "jw" + w["id"], "no": "WAL-" + w["id"][-6:].upper(), "ts": now(), "date": today(),
                              "memo": "Client wallet top-up · " + (w.get("name") or "") + " · " + METHOD.get(w.get("method"), w.get("method") or "") + (" · " + w["txn"] if w.get("txn") else ""),
                              "fac": "general", "kind": "wallet", "auto": "wallet", "ref": w["id"], "status": "ok", "by": w.get("by") or "Client wallet",
                              "lines": [{"acct": acct, "dr": amt, "cr": 0}, {"acct": WALLET_ACCT, "dr": 0, "cr": amt}]})


def refund_journal(c, w):
    acct = "1000" if w.get("method") == "cash" else "1010"
    amt = round(-(w.get("amount") or 0))
    S.put_doc(c, "journals", {"id": "jw" + w["id"], "no": "WAL-" + w["id"][-6:].upper(), "ts": now(), "date": today(),
                              "memo": "Client wallet refund · " + (w.get("name") or "") + (" · " + w["note"] if w.get("note") else ""),
                              "fac": "general", "kind": "wallet", "auto": "wallet", "ref": w["id"], "status": "ok", "by": w.get("by") or "Director",
                              "lines": [{"acct": WALLET_ACCT, "dr": amt, "cr": 0}, {"acct": acct, "dr": 0, "cr": amt}]})


METHOD = {"cash": "Cash at La Cadie", "momo": "MTN MoMo", "pesapal": "Pesapal", "manual": "MoMo to the owner's number", "demo": "Practice (demo)", "wallet": "Client wallet"}


def note(c, title, body, kind, ref=None, to="director"):
    S.put_doc(c, "notes", {"id": "n" + secrets.token_hex(5), "ts": now(), "to": to, "kind": kind, "ref": ref, "title": title, "body": body, "read": False})


def receipt_no(c, tag):
    d = today()
    n = c.execute("SELECT COUNT(*) FROM docs WHERE tbl='sales' AND date=?", (d,)).fetchone()[0] + 1
    return d[2:].replace("-", "") + "-" + tag + str(n).zfill(3)


def make_sale(c, cust, svc, amount, by, note_txt="", booking_id=None, hold_id=None):
    n = dt.datetime.now()
    s = {"id": "s" + secrets.token_hex(6), "no": receipt_no(c, "W"), "ts": now(), "date": today(), "hour": n.hour,
         "fac": svc.get("fac"), "kind": svc.get("kind") or "daily", "label": svc.get("label") or "Service",
         "cust_id": cust.get("id"), "name": cust.get("name"), "phone": cust.get("phone") or "", "ctype": cust.get("ctype") or "individual",
         "heads": max(1, int(svc.get("heads") or 1)), "sessions": None, "band": svc.get("band"), "mins": svc.get("mins"),
         "list": round(svc.get("list") if svc.get("list") is not None else amount), "amount": round(amount), "cost": round(svc.get("cost") or 0),
         "discount": max(0, round((svc.get("list") or amount) - amount)), "reason": "", "status": "ok", "pay": "wallet", "cash_acct": WALLET_ACCT,
         "by": by, "note": ("Paid from the client wallet" + (" · " + note_txt if note_txt else "")), "member_id": None, "booking_id": booking_id, "wallet_id": hold_id}
    if svc.get("venue"):
        s["venue"], s["event"] = svc.get("venue"), svc.get("event")
    S.put_doc(c, "sales", s)
    return s


def new_entry(cust, kind, amount, **kw):
    w = {"id": "w" + secrets.token_hex(6), "ts": now(), "date": today(), "cust_id": cust.get("id"), "name": cust.get("name"),
         "phone": cust.get("phone") or "", "cno": cust.get("cno"), "kind": kind, "amount": round(amount), "status": "pending"}
    w.update(kw)
    return w


def place_hold(c, cust, svc, booking_id=None, link_id=None, by="Client app"):
    amt = round(svc.get("list") or 0)
    if amt <= 0:
        raise ValueError("This service has no price yet: it cannot be paid from the wallet.")
    if balance(wallet_of(c, cust["id"])) < amt:
        raise ValueError("Not enough money in the wallet.")
    w = new_entry(cust, "hold", -amt, status="done", svc=svc, booking_id=booking_id, link_id=link_id, by=by, label=svc.get("label"), fac=svc.get("fac"))
    S.put_doc(c, "wallet", w)
    return w


def use_hold(c, w, by, heads=None):
    """A booking or a prepaid service is used: the held money becomes a sale (income) today."""
    if w.get("kind") != "hold" or w.get("status") != "done":
        raise ValueError("This prepaid amount was already used or released.")
    cust = S.get_doc(c, "customers", w["cust_id"]) or {"id": w["cust_id"], "name": w.get("name"), "phone": w.get("phone")}
    svc = dict(w.get("svc") or {})
    if heads:
        svc["heads"] = heads
    s = make_sale(c, cust, svc, -(w.get("amount") or 0), by, "prepaid in the app" if not w.get("link_id") else "paid by payment link", w.get("booking_id"), w["id"])
    w.update(kind="charge", sale_id=s["id"], used_ts=now(), used_by=by)
    S.put_doc(c, "wallet", w)
    if w.get("booking_id"):
        b = S.get_doc(c, "bookings", w["booking_id"])
        if b:
            b.update(paid=True, sale_id=s["id"])
            S.put_doc(c, "bookings", b)
    return s


def release_hold(c, w, by, why):
    if w.get("kind") != "hold" or w.get("status") != "done":
        return False
    w.update(status="void", released_ts=now(), released_by=by, release_why=why)
    S.put_doc(c, "wallet", w)
    return True


def on_booking_saved(c, old, row):
    """server.put calls this: a booking with money held in a wallet that is cancelled gives the money back to the wallet."""
    if old and old.get("hold") and row.get("status") == "cancelled" and old.get("status") != "cancelled":
        w = S.get_doc(c, "wallet", old["hold"])
        if w and release_hold(c, w, "Office", "Booking cancelled"):
            row["note"] = ((row.get("note") or old.get("note") or "") + " · " if (row.get("note") or old.get("note")) else "") + money(-(w.get("amount") or 0)) + " returned to the client's wallet"


def settle(c, w, ok, info=None):
    """A top-up is confirmed (or failed). Runs once: a second confirmation of the same payment changes nothing."""
    if w.get("status") != "pending":
        return w
    info = info or {}
    if not ok:
        w.update(status="failed", failed_ts=now(), why=info.get("why") or "Not approved")
        S.put_doc(c, "wallet", w)
        return w
    w.update(status="done", done_ts=now())
    for k in ("txn", "provider_ref", "paid_with", "confirmed_by"):
        if info.get(k):
            w[k] = info[k]
    S.put_doc(c, "wallet", w)
    topup_journal(c, w)
    cust = S.get_doc(c, "customers", w["cust_id"]) or {}
    then = w.get("then") or {}
    msg = ""
    try:
        if then.get("book"):
            b = do_book(c, cust, then["book"], "wallet")
            msg = " and booked " + b["label"] + " on " + S.nice_day(b["date"]) + " " + b["time"]
        elif then.get("svc"):
            place_hold(c, cust, then["svc"], link_id=w.get("link_id"))
            msg = " for " + then["svc"].get("label", "a service") + " (prepaid: used at check-in)"
    except ValueError as e:
        msg = " (" + str(e) + " The money stays in the wallet.)"
    if w.get("link_id"):
        lk = S.get_doc(c, "paylinks", w["link_id"])
        if lk:
            lk["paid_n"] = (lk.get("paid_n") or 0) + 1
            lk["paid_total"] = round((lk.get("paid_total") or 0) + (w.get("amount") or 0))
            lk["last_paid"] = now()
            if lk.get("once"):
                lk["status"] = "paid"
            S.put_doc(c, "paylinks", lk)
            note(c, "Paid by link · " + (w.get("name") or "") + " · " + money(w.get("amount")),
                 (lk.get("title") or "Payment link") + " · " + (w.get("phone") or "") + " · " + METHOD.get(w.get("method"), "") + msg, "linkpaid", w["id"])
    w["result"] = msg.strip()
    S.put_doc(c, "wallet", w)
    return w


# ---------------------------------------------------------------- prices (the client app is not trusted: the server prices everything)
def prices(c):
    st = S.get_doc(c, "settings", "main") or {}
    p = st.get("prices") or S.DEFAULT_PRICES
    p.setdefault("venue", S.DEFAULT_PRICES["venue"])
    return p


def band_for(p, hhmm):
    return "evening" if (hhmm or "12:00") >= (p.get("turf", {}).get("evening_from") or "18:00") else "day"


def dur(m):
    return {60: "1 hour", 90: "1½ hours", 120: "2 hours"}.get(int(m or 60), str(m) + " min")


def quote(c, cust, q):
    """Same prices as LC.quote in core.js (daily items, turf slots, venue). Memberships are sold at the till."""
    p = prices(c)
    fac, kind = q.get("fac"), q.get("kind")
    heads = max(1, min(200, int(q.get("heads") or 1)))
    rate = ((cust or {}).get("rate") or {})
    if fac == "aerobics" and kind == "daily":
        u = rate.get("aerobics_daily") or p["aerobics"]["daily"]["price"]
        return {"fac": fac, "kind": "daily", "heads": heads, "list": u * heads, "cost": p["aerobics"]["daily"].get("cost", 0) * heads, "label": "Daily session" + (" ×" + str(heads) if heads > 1 else "")}
    if fac == "basketball" and kind == "daily":
        u = rate.get("basketball_daily") or p["basketball"]["daily"]["price"]
        return {"fac": fac, "kind": "daily", "heads": heads, "list": u * heads, "cost": p["basketball"]["daily"].get("cost", 0) * heads, "label": "Daily pass" + (" ×" + str(heads) if heads > 1 else "")}
    if fac == "turf":
        mins = int(q.get("mins") or 60)
        if mins not in (60, 90, 120):
            raise ValueError("Choose 1 hour, 1½ hours or 2 hours.")
        band = band_for(p, q.get("time")) if q.get("time") else (q.get("band") if q.get("band") in ("day", "evening") else band_for(p, dt.datetime.now().strftime("%H:%M")))
        t = p["turf"][band][str(mins)]
        return {"fac": fac, "kind": "turf", "heads": heads, "mins": mins, "band": band, "list": t["price"], "cost": t.get("cost", 0),
                "label": ("Evening" if band == "evening" else "Day time") + " · " + dur(mins)}
    if fac == "venue":
        v = p["venue"]
        vlen = q.get("vlen") if q.get("vlen") in ("hours", "half", "full") else "hours"
        hrs = max(1, min(14, int(q.get("hours") or 1)))
        base = v["full"] if vlen == "full" else v["half"] if vlen == "half" else {"price": v["hour"]["price"] * hrs, "cost": v["hour"].get("cost", 0) * hrs}
        ev = str(q.get("event") or "Event")[:40]
        where = {"gardens": "Gardens & tents", "turf": "Football Turf", "basketball": "Basketball Court", "aerobics": "Aerobics Classes area", "other": "Other place"}.get(q.get("venue"), "Gardens & tents")
        lab = ev + " · " + where + " · " + ({"full": "Full day", "half": "Half day"}.get(vlen) or (str(hrs) + (" hour" if hrs == 1 else " hours")))
        mins = 720 if vlen == "full" else 360 if vlen == "half" else hrs * 60
        return {"fac": fac, "kind": "venue", "heads": heads, "mins": mins, "vlen": vlen, "venue": q.get("venue") or "gardens", "event": ev,
                "list": base.get("price") or 0, "cost": base.get("cost") or 0, "label": lab}
    raise ValueError("Choose a service.")


def turf_clash(c, date, time_, mins, skip=None):
    def mm(t):
        h, m = (t or "00:00").split(":")[:2]
        return int(h) * 60 + int(m)
    a = mm(time_)
    b = a + int(mins)
    for x in S.all_docs(c, "bookings", "AND date=?", (date,)):
        if x.get("id") == skip or x.get("status") in ("cancelled", "noshow"):
            continue
        if x.get("fac") == "turf" or (x.get("fac") == "venue" and x.get("venue") == "turf"):
            s0 = mm(x.get("time"))
            if a < s0 + int(x.get("mins") or 60) and b > s0:
                return x
    return None


def do_book(c, cust, q, pay):
    p = prices(c)
    d = str(q.get("date") or "")[:10]
    t = str(q.get("time") or "")[:5]
    try:
        dd = dt.date.fromisoformat(d)
    except ValueError:
        raise ValueError("Choose the date.")
    if dd < dt.date.today() or dd > dt.date.today() + dt.timedelta(days=120):
        raise ValueError("Choose a date from today up to 4 months ahead.")
    if len(t) != 5 or t < (p.get("open") or "06:00") or t > (p.get("close") or "23:00"):
        raise ValueError("Choose a time between " + (p.get("open") or "06:00") + " and " + (p.get("close") or "23:00") + ".")
    if d == today() and t < dt.datetime.now().strftime("%H:%M"):
        raise ValueError("That time today has already passed.")
    qq = quote(c, cust, dict(q, time=t))
    if qq["fac"] == "turf" or (qq["fac"] == "venue" and qq.get("venue") == "turf"):
        x = turf_clash(c, d, t, qq.get("mins") or 60)
        if x:
            raise ValueError("The turf is already booked from {} on {}. Choose another time.".format(x.get("time"), S.nice_day(d)))
    b = {"id": "b" + secrets.token_hex(6), "date": d, "time": t, "fac": qq["fac"], "band": qq.get("band"), "mins": qq.get("mins") or 60,
         "venue": qq.get("venue"), "event": qq.get("event"), "vlen": qq.get("vlen"), "people": qq["heads"] if qq["fac"] in ("venue", "aerobics", "basketball") else None,
         "label": qq["label"], "cust_id": cust["id"], "name": cust.get("name"), "phone": cust.get("phone") or "", "ctype": cust.get("ctype") or "individual",
         "amount": qq["list"], "list": qq["list"], "cost": qq["cost"], "paid": False, "sale_id": None, "status": "booked", "ts": now(), "by": "Client app",
         "src": "app", "note": str(q.get("note") or "")[:200]}
    if qq["fac"] == "venue" and not qq["list"]:
        b["note"] = ("Price to agree with the office" + (" · " + b["note"] if b["note"] else ""))
        pay = "later"
    if pay == "wallet":
        w = place_hold(c, cust, dict(qq, heads=qq["heads"]), booking_id=b["id"])
        b["hold"] = w["id"]
        b["wallet"] = True
    S.put_doc(c, "bookings", b)
    note(c, "App booking · " + (cust.get("name") or "") + " · " + S.FAC_NAMES.get(b["fac"], b["fac"]),
         b["label"] + " · " + S.nice_day(d) + " " + t + " · " + ("paid from the wallet (" + money(b["amount"]) + " held)" if b.get("hold") else ("pays at La Cadie " + money(b["amount"]) if b["amount"] else "price to agree")),
         "appbook", b["id"], to="director")
    note(c, "App booking · " + (cust.get("name") or ""), b["label"] + " · " + S.nice_day(d) + " " + t + (" · PAID from wallet" if b.get("hold") else " · to pay at the till"), "appbook", b["id"], to="attendant")
    send_alert(c, "appbook", "La Cadie app booking · " + S.FAC_NAMES.get(b["fac"], b["fac"]),
               (cust.get("name") or "") + " · " + b["label"] + "\n" + S.nice_day(d) + " at " + t + "\n" + ("Paid from the wallet: " + money(b["amount"]) if b.get("hold") else ("To pay at La Cadie: " + money(b["amount"]) if b["amount"] else "Price to agree")) + "\n" + (cust.get("phone") or ""))
    return b


# ---------------------------------------------------------------- MTN MoMo and Pesapal
def http(method, url, headers=None, body=None, timeout=30):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers=dict(headers or {}))
    if data is not None:
        req.add_header("Content-Type", "application/json")
    req.add_header("Accept", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw.strip() else {})
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            j = json.loads(raw)
        except ValueError:
            j = {"raw": raw.decode("utf-8", "replace")[:300]}
        return e.code, j
    except (urllib.error.URLError, OSError) as e:
        raise RuntimeError("The payment service could not be reached ({}). On a free PythonAnywhere account the address must be on the allow list first.".format(getattr(e, "reason", e)))


def mtn_conf(cfg):
    m = cfg["mtn"]
    sb = m.get("env") != "production"
    return {"base": (m.get("base") or ("https://sandbox.momodeveloper.mtn.com" if sb else "https://proxy.momoapi.mtn.com")).rstrip("/"),
            "target": m.get("target") or ("sandbox" if sb else "mtnuganda"), "currency": m.get("currency") or ("EUR" if sb else "UGX"),
            "user": m.get("user"), "key": m.get("key"), "sub": m.get("sub")}


def mtn_token(cfg):
    m = mtn_conf(cfg)
    if not (m["user"] and m["key"] and m["sub"]):
        raise RuntimeError("MTN MoMo keys are not set yet (Client app page → Payments).")
    t = TOKENS.get("mtn")
    if t and t["exp"] > time.time() + 60 and t["k"] == m["user"]:
        return t["tok"]
    basic = base64.b64encode((m["user"] + ":" + m["key"]).encode()).decode()
    code_, j = http("POST", m["base"] + "/collection/token/", {"Authorization": "Basic " + basic, "Ocp-Apim-Subscription-Key": m["sub"]}, {})
    if code_ != 200 or not j.get("access_token"):
        raise RuntimeError("MTN refused the keys ({}): {}".format(code_, j.get("message") or j.get("error") or j))
    TOKENS["mtn"] = {"tok": j["access_token"], "exp": time.time() + int(j.get("expires_in") or 3600), "k": m["user"]}
    return j["access_token"]


def mtn_request(cfg, w, callback):
    m = mtn_conf(cfg)
    tok = mtn_token(cfg)
    ref = str(uuid.uuid4())
    h = {"Authorization": "Bearer " + tok, "X-Reference-Id": ref, "X-Target-Environment": m["target"], "Ocp-Apim-Subscription-Key": m["sub"]}
    if callback.startswith("https://"):
        h["X-Callback-Url"] = callback
    body = {"amount": str(int(w["amount"])), "currency": m["currency"], "externalId": w["id"],
            "payer": {"partyIdType": "MSISDN", "partyId": msisdn(w.get("payer") or w.get("phone"))},
            "payerMessage": "La Cadie " + (w.get("label") or "wallet top-up")[:20], "payeeNote": (w.get("name") or "")[:30] + " " + w["id"]}
    code_, j = http("POST", m["base"] + "/collection/v1_0/requesttopay", h, body)
    if code_ != 202:
        raise RuntimeError("MTN did not accept the request ({}): {}".format(code_, j.get("message") or j))
    return ref


def mtn_status(cfg, ref):
    m = mtn_conf(cfg)
    tok = mtn_token(cfg)
    code_, j = http("GET", m["base"] + "/collection/v1_0/requesttopay/" + ref, {"Authorization": "Bearer " + tok, "X-Target-Environment": m["target"], "Ocp-Apim-Subscription-Key": m["sub"]})
    if code_ != 200:
        return "PENDING", j
    return str(j.get("status") or "PENDING").upper(), j


def pp_base(cfg):
    p = cfg["pesapal"]
    return (p.get("base") or ("https://cybqa.pesapal.com/pesapalv3" if p.get("env") != "production" else "https://pay.pesapal.com/v3")).rstrip("/")


def pp_token(cfg):
    p = cfg["pesapal"]
    if not (p.get("key") and p.get("secret")):
        raise RuntimeError("Pesapal keys are not set yet (Client app page → Payments).")
    t = TOKENS.get("pp")
    if t and t["exp"] > time.time() + 30 and t["k"] == p["key"]:
        return t["tok"]
    code_, j = http("POST", pp_base(cfg) + "/api/Auth/RequestToken", {}, {"consumer_key": p["key"], "consumer_secret": p["secret"]})
    if code_ != 200 or not j.get("token"):
        raise RuntimeError("Pesapal refused the keys: {}".format(j.get("error") or j.get("message") or j))
    TOKENS["pp"] = {"tok": j["token"], "exp": time.time() + 240, "k": p["key"]}
    return j["token"]


def pp_order(c, cfg, w, site):
    tok = pp_token(cfg)
    hdr = {"Authorization": "Bearer " + tok}
    if not cfg["pesapal"].get("ipn_id"):
        code_, j = http("POST", pp_base(cfg) + "/api/URLSetup/RegisterIPN", hdr, {"url": site + "/api/hook/pesapal", "ipn_notification_type": "GET"})
        if not j.get("ipn_id"):
            raise RuntimeError("Pesapal did not register the notification address: {}".format(j.get("error") or j))
        cfg["pesapal"]["ipn_id"] = j["ipn_id"]
        with S.LOCK, S.conn() as c2:
            save_cfg(c2, cfg)
    nm = (w.get("name") or "La Cadie client").split(" ")
    body = {"id": w["id"], "currency": "UGX", "amount": int(w["amount"]), "description": ("La Cadie · " + (w.get("label") or "Wallet top-up"))[:100],
            "callback_url": site + "/pay/done?ref=" + w["id"], "notification_id": cfg["pesapal"]["ipn_id"],
            "billing_address": {"phone_number": norm_phone(w.get("payer") or w.get("phone")), "email_address": w.get("email") or "", "country_code": "UG",
                                "first_name": nm[0][:30], "last_name": " ".join(nm[1:])[:30]}}
    code_, j = http("POST", pp_base(cfg) + "/api/Transactions/SubmitOrderRequest", hdr, body)
    if not j.get("redirect_url"):
        raise RuntimeError("Pesapal did not create the payment: {}".format(j.get("error") or j.get("message") or j))
    return j["order_tracking_id"], j["redirect_url"]


def pp_status(cfg, tracking):
    tok = pp_token(cfg)
    code_, j = http("GET", pp_base(cfg) + "/api/Transactions/GetTransactionStatus?orderTrackingId=" + tracking, {"Authorization": "Bearer " + tok})
    return int(j.get("status_code") or 0), j


def start_collection(h, w):
    """Save the pending top-up, then ask the payment service (outside the lock: a slow network never blocks the till)."""
    with S.conn() as c:
        cfg = pay_cfg(c)
    mode = cfg["mode"]
    site = base_url(h, cfg)
    out = {"ref": w["id"], "mode": mode, "amount": w["amount"]}
    w["method"] = {"demo": "demo", "manual": "manual", "mtn": "momo", "pesapal": "pesapal"}.get(mode, mode)
    with S.LOCK, S.conn() as c:
        S.put_doc(c, "wallet", w)
    if mode == "manual":
        amt = int(w["amount"])
        out.update(to=cfg["owner_momo"], to_name=cfg["owner_name"], ussd="*165*1*1*{}*{}#".format(norm_phone(cfg["owner_momo"]), amt))
    elif mode in ("mtn", "pesapal"):
        try:
            if mode == "mtn":
                ref = mtn_request(cfg, w, site + "/api/hook/mtn")
                upd = {"provider_ref": ref}
            else:
                ref, url = pp_order(None, cfg, w, site)
                upd = {"provider_ref": ref}
                out["redirect"] = url
        except RuntimeError as e:
            with S.LOCK, S.conn() as c:
                w2 = S.get_doc(c, "wallet", w["id"])
                settle(c, w2, False, {"why": str(e)})
            raise ValueError(str(e))
        with S.LOCK, S.conn() as c:
            w2 = S.get_doc(c, "wallet", w["id"])
            w2.update(upd)
            S.put_doc(c, "wallet", w2)
    return out


def check_status(ref):
    """Look at a pending payment again (the app asks every few seconds; the provider's callback does the same)."""
    with S.conn() as c:
        w = S.get_doc(c, "wallet", ref)
        cfg = pay_cfg(c)
    if not w:
        raise ValueError("Payment not found.")
    if w.get("status") == "pending" and w.get("provider_ref"):
        try:
            if w.get("method") == "momo":
                st, j = mtn_status(cfg, w["provider_ref"])
                if st in ("SUCCESSFUL", "FAILED", "REJECTED", "TIMEOUT"):
                    with S.LOCK, S.conn() as c:
                        w = settle(c, S.get_doc(c, "wallet", ref), st == "SUCCESSFUL",
                                   {"txn": j.get("financialTransactionId"), "why": j.get("reason") if isinstance(j.get("reason"), str) else (j.get("reason") or {}).get("message", "Not approved on the phone"), "paid_with": "MTN MoMo"})
            elif w.get("method") == "pesapal":
                sc, j = pp_status(cfg, w["provider_ref"])
                if sc == 1 and float(j.get("amount") or 0) + 0.5 >= float(w["amount"]) and (j.get("currency") or "UGX") == "UGX":
                    with S.LOCK, S.conn() as c:
                        w = settle(c, S.get_doc(c, "wallet", ref), True, {"txn": j.get("confirmation_code"), "paid_with": j.get("payment_method") or "Pesapal"})
                elif sc in (2, 3):
                    with S.LOCK, S.conn() as c:
                        w = settle(c, S.get_doc(c, "wallet", ref), False, {"why": j.get("payment_status_description") or "Payment failed"})
        except RuntimeError:
            pass  # try again on the next check
    return w


def pub_entry(w):
    if not w:
        return None
    return {k: w.get(k) for k in ("id", "ts", "date", "kind", "amount", "status", "method", "label", "fac", "txn", "why", "result", "booking_id", "used_ts", "name", "link_id")}


# ---------------------------------------------------------------- the client's own data
def client_of(h):
    tok = h.headers.get("X-Client") or ""
    if not tok:
        return None
    with S.conn() as c:
        r = c.execute("SELECT cust_id FROM client_sessions WHERE token=?", (tok,)).fetchone()
        return S.get_doc(c, "customers", r[0]) if r else None


def card_of(cust):
    return {"id": cust["id"], "name": cust.get("name"), "phone": cust.get("phone") or "", "email": cust.get("email") or "", "cno": cust.get("cno"),
            "card": ("LC-" + str(cust["cno"])) if cust.get("cno") else "", "qr": cust.get("qr"), "chk": cust.get("chk"),
            "since": ((cust.get("app") or {}).get("since") or cust.get("ts") or "")[:10], "verified": bool((cust.get("app") or {}).get("verified")), "ctype": cust.get("ctype") or "individual"}


def ensure_card(c, cust):
    ch = False
    if not cust.get("qr"):
        cust["qr"] = "K" + code(10)
        ch = True
    if not cust.get("chk"):
        cust["chk"] = code(6)
        ch = True
    if not cust.get("cno"):
        cust["cno"] = S.next_cno(c)
        ch = True
    if ch:
        S.put_doc(c, "customers", cust)
    return cust


def me_payload(c, cust):
    cust = ensure_card(c, cust)
    rows = wallet_of(c, cust["id"])
    st = S.get_doc(c, "settings", "main") or {}
    cl = st.get("client") or {}
    owners = st.get("owners") or S.DEFAULT_OWNERS
    bks = [b for b in S.all_docs(c, "bookings", "AND data LIKE ?", ('%"cust_id":"' + cust["id"] + '"%',)) if b.get("cust_id") == cust["id"]]
    bks.sort(key=lambda b: (b.get("date") or "", b.get("time") or ""), reverse=True)
    mem = [m for m in S.all_docs(c, "memberships", "AND data LIKE ?", ('%"cust_id":"' + cust["id"] + '"%',)) if m.get("cust_id") == cust["id"] and m.get("status") == "active"]
    fb = [f for f in S.all_docs(c, "feedback", "AND data LIKE ?", ('%"cust_id":"' + cust["id"] + '"%',)) if f.get("cust_id") == cust["id"]]
    fb.sort(key=lambda f: f.get("ts") or "", reverse=True)
    visits = c.execute("SELECT COUNT(*) FROM docs WHERE tbl='sales' AND data LIKE ?", ('%"cust_id":"' + cust["id"] + '"%',)).fetchone()[0]
    rows.sort(key=lambda w: w.get("ts") or "", reverse=True)
    return {
        "me": card_of(cust),
        "wallet": {"balance": balance(rows), "held": held(rows), "entries": [pub_entry(w) for w in rows[:80]],
                   "pending": [pub_entry(w) for w in rows if w.get("status") == "pending" and w.get("kind") == "topup"][:5],
                   "holds": [dict(pub_entry(w), svc=w.get("svc")) for w in rows if w.get("kind") == "hold" and w.get("status") == "done"]},
        "bookings": [{k: b.get(k) for k in ("id", "date", "time", "fac", "label", "mins", "amount", "paid", "status", "hold", "people", "src", "note")} for b in bks[:40]],
        "memberships": [{k: m.get(k) for k in ("id", "fac", "label", "from", "to", "sessions", "used")} for m in mem],
        "feedback": fb[:30], "visits": visits,
        "prices": prices(c), "pay": public_cfg(pay_cfg(c)),
        "contact": {"manager": cl.get("manager_name") or "La Cadie manager", "manager_wa": cl.get("manager_wa") or (owners[0]["phone"] if owners else ""),
                    "director": cl.get("director_name") or "Director", "director_wa": cl.get("director_wa") or (owners[-1]["phone"] if owners else ""),
                    "office": cl.get("office_phone") or ""},
        "server_time": now(),
    }


def new_session(c, cust_id):
    tok = "C" + secrets.token_urlsafe(24)
    c.execute("INSERT INTO client_sessions VALUES (?,?,?)", (tok, cust_id, time.time()))
    return tok


def pin_ok(pin):
    return isinstance(pin, str) and len(pin) == 4 and pin.isdigit()


def signup(h, b):
    name = " ".join(str(b.get("name") or "").split())[:60]
    phone = norm_phone(b.get("phone"))
    pin = str(b.get("pin") or "")
    if len(name) < 3:
        raise ValueError("Type your full name.")
    if not ok_phone(phone):
        raise ValueError("Type your phone number like 0772 123 456.")
    if not pin_ok(pin):
        raise ValueError("Choose a 4-digit PIN.")
    with S.LOCK, S.conn() as c:
        if c.execute("SELECT 1 FROM client_auth WHERE phone=?", (phone,)).fetchone():
            raise ValueError("This phone number already has a La Cadie account. Log in with your PIN.")
        cust = None
        for x in S.all_docs(c, "customers"):
            if norm_phone(x.get("phone")) == phone and x.get("status") != "void":
                cust = x
                break
        linked = bool(cust)
        if not cust:
            cust = {"id": "c" + secrets.token_hex(6), "name": name, "phone": phone, "ctype": "individual", "heads": 1, "ts": now(), "by": "Client app", "cno": S.next_cno(c)}
        cust["app"] = {"since": now(), "verified": False, "name_typed": name}
        if b.get("email"):
            cust["email"] = str(b["email"])[:80]
        if not cust.get("name"):
            cust["name"] = name
        ensure_card(c, cust)
        S.put_doc(c, "customers", cust)
        c.execute("INSERT OR REPLACE INTO client_auth VALUES (?,?,?,?)", (cust["id"], phone, S.hash_pin("c:" + pin), time.time()))
        tok = new_session(c, cust["id"])
        note(c, "New client on the app · " + cust["name"] + " (LC-" + str(cust["cno"]) + ")",
             phone + (" · already on the register, the card number is kept" if linked else " · a new customer") + ". Check the phone number at the first visit.", "appjoin", cust["id"])
        return {"token": tok, "linked": linked, **me_payload(c, cust)}


def login(h, b):
    phone = norm_phone(b.get("phone"))
    pin = str(b.get("pin") or "")
    f = FAILS.get(phone)
    if f and f[0] >= 5 and time.time() - f[1] < 600:
        raise PermissionError("Too many wrong PINs. Wait 10 minutes, or ask La Cadie reception to reset your PIN.")
    with S.LOCK, S.conn() as c:
        r = c.execute("SELECT cust_id, pin FROM client_auth WHERE phone=?", (phone,)).fetchone()
        if not r or r[1] != S.hash_pin("c:" + pin):
            if not f or time.time() - f[1] > 600:
                FAILS[phone] = [1, time.time()]
            else:
                f[0] += 1
            raise PermissionError("That phone number and PIN do not match." if r else "No La Cadie account with this phone number yet. Tap Create account.")
        FAILS.pop(phone, None)
        cust = S.get_doc(c, "customers", r[0])
        if not cust:
            raise PermissionError("This account was removed. Ask La Cadie reception.")
        tok = new_session(c, cust["id"])
        return {"token": tok, **me_payload(c, cust)}


# ---------------------------------------------------------------- v3.6 alerts to the director's and manager's phones
# Free ways only: a push notification through the free ntfy app (ntfy.sh) and an email through a Gmail account.
def alert_cfg(c):
    r = c.execute("SELECT v FROM meta WHERE k='alert_cfg'").fetchone()
    a = json.loads(r[0]) if r else {}
    a.setdefault("ntfy_topic", "lacadie-" + secrets.token_hex(5))
    a.setdefault("ntfy_server", "https://ntfy.sh")
    a.setdefault("ntfy_on", False)
    a.setdefault("email_on", False)
    a.setdefault("email_from", "")
    a.setdefault("email_pass", "")
    a.setdefault("email_to", "")
    a.setdefault("smtp_host", "smtp.gmail.com")
    a.setdefault("smtp_port", 465)
    a.setdefault("on", {"feedback": True, "appbook": True, "momocheck": True})
    if not r:
        c.execute("INSERT OR REPLACE INTO meta VALUES ('alert_cfg', ?)", (json.dumps(a),))
    return a


def masked_alerts(a):
    out = dict(a)
    out["email_pass"] = ("•" * 8 + a["email_pass"][-3:]) if a.get("email_pass") else ""
    return out


ALERT_LOG = []  # last results, shown on the Client app page


def _deliver(a, title, body):
    res = []
    if a.get("ntfy_on") and a.get("ntfy_topic"):
        try:
            req = urllib.request.Request(a["ntfy_server"].rstrip("/") + "/" + a["ntfy_topic"], data=body.encode("utf-8"), method="POST",
                                         headers={"Title": title.replace("·", "-").replace("★", "*").encode("ascii", "replace").decode(), "Tags": "lacadie", "Priority": "high"})
            with urllib.request.urlopen(req, timeout=15) as r:
                res.append("push sent" if r.status == 200 else "push answered " + str(r.status))
        except Exception as e:
            res.append("push failed: " + str(getattr(e, "reason", e))[:120])
    if a.get("email_on") and a.get("email_from") and a.get("email_pass") and a.get("email_to"):
        try:
            to = [x.strip() for x in str(a["email_to"]).replace(";", ",").split(",") if x.strip()]
            msg = "From: La Cadie <{}>\r\nTo: {}\r\nSubject: {}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n{}".format(a["email_from"], ", ".join(to), title, body)
            with smtplib.SMTP_SSL(a["smtp_host"], int(a["smtp_port"]), context=ssl.create_default_context(), timeout=20) as m:
                m.login(a["email_from"], a["email_pass"])
                m.sendmail(a["email_from"], to, msg.encode("utf-8"))
            res.append("email sent")
        except Exception as e:
            res.append("email failed: " + str(e)[:120])
    ALERT_LOG.insert(0, {"ts": now(), "title": title, "result": ", ".join(res) or "nothing switched on"})
    del ALERT_LOG[20:]
    return res


def send_alert(c, kind, title, body, wait=False):
    """Never slows the client down: the phone alert is sent in the background."""
    try:
        a = alert_cfg(c)
    except Exception:
        return []
    if not wait and not a.get("on", {}).get(kind, True):
        return []
    if wait:
        return _deliver(a, title, body)
    threading.Thread(target=_deliver, args=(a, title, body), daemon=True).start()
    return []


# ---------------------------------------------------------------- v3.6 reusable QR cards and one-scan undo
def find_ticket(c, code_):
    """A ticket by its own code, or the ticket that is active on a printed QR card today."""
    code_ = str(code_ or "").upper().replace("-", "").replace(" ", "")
    rows = S.all_docs(c, "tickets", "AND data LIKE ?", ("%" + code_ + "%",)) if code_ else []
    t = next((x for x in rows if x.get("code") == code_ or x.get("short") == code_), None)
    if t:
        return t, None
    card = next((x for x in S.all_docs(c, "qrcards") if x.get("code") == code_ or ("C" + str(x.get("no") or "").zfill(4)) == code_), None)
    if not card:
        return None, None
    act = [x for x in S.all_docs(c, "tickets", "AND data LIKE ?", ("%" + card["code"] + "%",)) if x.get("card") == card["code"] and x.get("status") == "issued"]
    act.sort(key=lambda x: x.get("ts") or "", reverse=True)
    return (act[0] if act else None), card


def undo(c, b, who, office):
    out = {}
    if b.get("booking_id") and not b.get("sale_id"):  # a booking that was already paid: only the start is undone
        bk = S.get_doc(c, "bookings", b["booking_id"])
        if not bk or bk.get("status") != "started":
            raise ValueError("Nothing to undo.")
        bk["status"] = "booked"
        S.put_doc(c, "bookings", bk)
        out["booking"] = bk
        tms = [x for x in S.all_docs(c, "timers", "AND data LIKE ?", ("%" + bk["id"] + "%",)) if x.get("booking_id") == bk["id"] and x.get("status") == "running"]
    elif b.get("ticket_id"):
        t = S.get_doc(c, "tickets", b["ticket_id"])
        if not t or t.get("status") != "used":
            raise ValueError("Nothing to undo.")
        if not office and t.get("used_by") != who:
            raise PermissionError("Only the person who checked it in can undo it.")
        if (dt.datetime.now() - dt.datetime.fromisoformat(t["used_ts"])).total_seconds() > 180:
            raise ValueError("Too late to undo (more than 3 minutes). Ask the director.")
        t.update(status="issued", used_ts=None, used_by=None, used_heads=None, undone=now())
        S.put_doc(c, "tickets", t)
        out["ticket"] = t
        tms = [x for x in S.all_docs(c, "timers", "AND data LIKE ?", ("%" + t["id"] + "%",)) if x.get("ticket_id") == t["id"] and x.get("status") == "running"]
    else:
        s = S.get_doc(c, "sales", b.get("sale_id"))
        if not s or s.get("status") == "void":
            raise ValueError("Nothing to undo.")
        if not office and s.get("by") != who:
            raise PermissionError("Only the person who checked it in can undo it.")
        if (dt.datetime.now() - dt.datetime.fromisoformat(s["ts"])).total_seconds() > 180:
            raise ValueError("Too late to undo (more than 3 minutes). Ask the director.")
        s.update(status="void", void_reason="Undone at the desk straight after the scan", voided_by=who, voided_at=now())
        S.put_doc(c, "sales", s)
        out["sale"] = s
        if s.get("wallet_id"):
            w = S.get_doc(c, "wallet", s["wallet_id"])
            if w and w.get("svc") and w.get("kind") == "charge":  # it was paid ahead / booked: hold the money again
                w.update(kind="hold", sale_id=None, used_ts=None, used_by=None)
            elif w:
                w.update(status="void", undone=now())
            if w:
                S.put_doc(c, "wallet", w)
                out["entry"] = w
        if s.get("member_id"):
            m = S.get_doc(c, "memberships", s["member_id"])
            if m:
                if m.get("sessions"):
                    m["used"] = max(0, (m.get("used") or 0) - int(s.get("heads") or 1))
                    if m.get("status") == "used":
                        m["status"] = "active"
                m["visits"] = max(0, (m.get("visits") or 1) - 1)
                S.put_doc(c, "memberships", m)
                out["membership"] = m
        if s.get("booking_id"):
            bk = S.get_doc(c, "bookings", s["booking_id"])
            if bk and bk.get("status") == "started":  # the payment for this booking was made at the scan: undo both
                bk.update(status="booked", paid=False, sale_id=None)
                S.put_doc(c, "bookings", bk)
                out["booking"] = bk
        tms = [x for x in S.all_docs(c, "timers", "AND data LIKE ?", ("%" + s["id"] + "%",)) if x.get("sale_id") == s["id"] and x.get("status") == "running"]
    for tm in tms:
        tm.update(status="done", ended=now(), note="Undone straight after the scan")
        S.put_doc(c, "timers", tm)
    out["timers"] = tms
    return out


# ---------------------------------------------------------------- routing
def is_new(p):
    return p.startswith(("/api/c/", "/api/pay/", "/api/desk/", "/api/wallet/", "/api/hook/"))


def handle_get(h, p, q):
    g = lambda k, d="": (q.get(k) or [d])[0]
    try:
        if p == "/api/c/me":
            cust = client_of(h)
            if not cust:
                return h.err("Please log in again.", 401)
            with S.LOCK, S.conn() as c:
                return h.send_json(me_payload(c, cust))
        if p == "/api/pay/status":
            return h.send_json({"entry": pub_entry(check_status(g("ref")))})
        if p == "/api/pay/link":
            with S.conn() as c:
                lk = next((x for x in S.all_docs(c, "paylinks") if x.get("code") == g("code").upper()), None)
                if not lk:
                    return h.err("This payment link does not exist. Ask La Cadie for a new one.", 404)
                st = S.get_doc(c, "settings", "main") or {}
                return h.send_json({"link": {k: lk.get(k) for k in ("code", "title", "amount", "fac", "note", "status", "kind", "once", "svc", "name")},
                                    "pay": public_cfg(pay_cfg(c)), "park": st.get("park") or "La Cadie Sports & Leisure Park"})
        if p == "/api/hook/pesapal":
            return pesapal_hook(h, q)
        if p == "/api/pay/ticket":  # a cash point ticket opened without a staff login: only what is printed on it
            with S.conn() as c:
                t, card = find_ticket(c, g("code"))
                if card and not t:
                    return h.send_json({"card": {"no": card.get("no"), "active": False}})
                if not t:
                    return h.err("Ticket not found.", 404)
                return h.send_json({"ticket": {k: t.get(k) for k in ("code", "short", "date", "valid_to", "fac", "label", "heads", "status", "used_ts")}})
        if p == "/api/wallet/alertcfg":
            u = h.me()
            if not u or u["role"] != "director":
                return h.err("Only the director can see the phone alerts.", 403)
            with S.LOCK, S.conn() as c:
                return h.send_json(dict(masked_alerts(alert_cfg(c)), log=ALERT_LOG[:8]))
        if p == "/api/wallet/paycfg":
            u = h.me()
            if not u or u["role"] != "director":
                return h.err("Only the director can see the payment settings.", 403)
            with S.conn() as c:
                return h.send_json(masked_cfg(pay_cfg(c)))
    except PermissionError as e:
        return h.err(str(e), 403)
    except ValueError as e:
        return h.err(str(e))
    return h.err("Unknown address", 404)


def handle_post(h, p, b):
    try:
        if p == "/api/c/signup":
            return h.send_json(signup(h, b))
        if p == "/api/c/login":
            return h.send_json(login(h, b))
        if p == "/api/hook/mtn":
            return mtn_hook(h, b)
        if p == "/api/hook/pesapal":
            return pesapal_hook(h, {k: [v] for k, v in (b or {}).items()})
        if p.startswith("/api/pay/"):
            return pay_post(h, p, b)
        if p.startswith("/api/c/"):
            cust = client_of(h)
            if not cust:
                return h.err("Please log in again.", 401)
            return client_post(h, p, b, cust)
        if p.startswith("/api/desk/") or p.startswith("/api/wallet/"):
            u = h.me()
            if not u:
                return h.err("Please log in again.", 401)
            return staff_post(h, p, b, u)
    except PermissionError as e:
        return h.err(str(e), 403)
    except ValueError as e:
        return h.err(str(e))
    return h.err("Unknown address", 404)


def amount_ok(a, lo=500):
    try:
        a = int(round(float(a)))
    except (TypeError, ValueError):
        raise ValueError("Type the amount.")
    if a < lo:
        raise ValueError("The smallest amount is " + money(lo) + ".")
    if a > MAX_TOPUP:
        raise ValueError("The largest amount in one payment is " + money(MAX_TOPUP) + ".")
    return a


def client_post(h, p, b, cust):
    if p == "/api/c/logout":
        with S.conn() as c:
            c.execute("DELETE FROM client_sessions WHERE token=?", (h.headers.get("X-Client") or "",))
        return h.send_json({"ok": True})
    if p == "/api/c/profile":
        with S.LOCK, S.conn() as c:
            cu = S.get_doc(c, "customers", cust["id"])
            if b.get("email") is not None:
                cu["email"] = str(b["email"]).strip()[:80]
            if b.get("pin"):
                if not pin_ok(str(b["pin"])):
                    raise ValueError("Choose a 4-digit PIN.")
                r = c.execute("SELECT pin FROM client_auth WHERE cust_id=?", (cu["id"],)).fetchone()
                if not r or r[0] != S.hash_pin("c:" + str(b.get("old_pin") or "")):
                    raise PermissionError("Your current PIN is not right.")
                c.execute("UPDATE client_auth SET pin=? WHERE cust_id=?", (S.hash_pin("c:" + str(b["pin"])), cu["id"]))
            S.put_doc(c, "customers", cu)
            return h.send_json(me_payload(c, cu))
    if p == "/api/c/topup":
        amt = amount_ok(b.get("amount"))
        payer = norm_phone(b.get("phone") or cust.get("phone"))
        if not ok_phone(payer):
            raise ValueError("Type the MoMo number that pays, like 0772 123 456.")
        then = {}
        if b.get("book"):
            then["book"] = b["book"]
        if b.get("svc"):
            with S.conn() as c:
                then["svc"] = quote(c, cust, b["svc"])
        w = new_entry(cust, "topup", amt, payer=payer, then=then, label="Wallet top-up" if not then else "Top-up and pay", by="Client app")
        return h.send_json(start_collection(h, w))
    if p == "/api/c/book":
        with S.LOCK, S.conn() as c:
            cu = S.get_doc(c, "customers", cust["id"])
            bk = do_book(c, cu, b, "wallet" if b.get("pay") == "wallet" else "later")
            return h.send_json({"booking": bk, **me_payload(c, cu)})
    if p == "/api/c/quote":
        with S.conn() as c:
            return h.send_json(quote(c, cust, b))
    if p == "/api/c/prepay":
        with S.LOCK, S.conn() as c:
            cu = S.get_doc(c, "customers", cust["id"])
            svc = quote(c, cu, b)
            if svc["fac"] == "venue":
                raise ValueError("Events are booked with a date: use Book.")
            w = place_hold(c, cu, svc)
            note(c, "Prepaid in the app · " + cu["name"], svc["label"] + " · " + money(svc["list"]) + " held in the wallet until check-in.", "appbook", w["id"], to="attendant")
            return h.send_json({"hold": pub_entry(w), **me_payload(c, cu)})
    if p == "/api/c/cancel":
        with S.LOCK, S.conn() as c:
            cu = S.get_doc(c, "customers", cust["id"])
            if b.get("hold_id"):
                w = S.get_doc(c, "wallet", b["hold_id"])
                if not w or w.get("cust_id") != cu["id"] or w.get("booking_id"):
                    raise ValueError("This prepaid amount cannot be cancelled here.")
                release_hold(c, w, "Client app", "Cancelled by the client")
                return h.send_json(me_payload(c, cu))
            bk = S.get_doc(c, "bookings", b.get("booking_id"))
            if not bk or bk.get("cust_id") != cu["id"]:
                raise ValueError("Booking not found.")
            if bk.get("status") != "booked":
                raise ValueError("This booking can no longer be cancelled.")
            start = dt.datetime.fromisoformat(bk["date"] + "T" + bk["time"])
            if start - dt.datetime.now() < dt.timedelta(hours=2):
                raise ValueError("It starts in less than 2 hours: please call La Cadie to cancel.")
            bk.update(status="cancelled", cancelled_ts=now(), cancelled_by="Client app")
            if bk.get("hold"):
                w = S.get_doc(c, "wallet", bk["hold"])
                if w:
                    release_hold(c, w, "Client app", "Booking cancelled by the client")
            S.put_doc(c, "bookings", bk)
            note(c, "App booking cancelled · " + cu["name"], bk["label"] + " · " + S.nice_day(bk["date"]) + " " + bk["time"] + (" · money returned to the wallet" if bk.get("hold") else ""), "appbook", bk["id"])
            return h.send_json(me_payload(c, cu))
    if p == "/api/c/feedback":
        txt = " ".join(str(b.get("text") or "").split())[:1500]
        if len(txt) < 3:
            raise ValueError("Write what happened or what you suggest.")
        kind = b.get("kind") if b.get("kind") in FB_KINDS else "feedback"
        cat = b.get("cat") if b.get("cat") in FB_CATS else "other"
        try:
            rating = max(0, min(5, int(b.get("rating") or 0)))
        except (TypeError, ValueError):
            rating = 0
        with S.LOCK, S.conn() as c:
            cu = S.get_doc(c, "customers", cust["id"])
            st = S.get_doc(c, "settings", "main") or {}
            resp = ((st.get("client") or {}).get("resp") or {}).get(cat) or ""
            n = c.execute("SELECT COUNT(*) FROM docs WHERE tbl='feedback'").fetchone()[0] + 1
            f = {"id": "f" + secrets.token_hex(5), "no": "FB-" + str(n).zfill(4), "ts": now(), "date": today(), "cust_id": cu["id"], "name": cu.get("name"),
                 "phone": cu.get("phone") or "", "cno": cu.get("cno"), "kind": kind, "cat": cat, "text": txt, "rating": rating, "status": "new", "assign": resp, "replies": [], "src": "app"}
            S.put_doc(c, "feedback", f)
            users = {u["id"]: u for u in S.all_docs(c, "users")}
            to = "attendant" if resp and users.get(resp, {}).get("role") == "attendant" else "director"
            note(c, FB_KINDS[kind] + " · " + FB_CATS[cat] + " · " + (cu.get("name") or ""), ("★" * rating + " · " if rating else "") + txt[:220], "feedback", f["id"], to=to)
            if to != "director":
                note(c, FB_KINDS[kind] + " · " + FB_CATS[cat] + " · " + (cu.get("name") or ""), ("★" * rating + " · " if rating else "") + txt[:220], "feedback", f["id"], to="director")
            send_alert(c, "feedback", "La Cadie " + FB_KINDS[kind].lower() + " " + f["no"] + " · " + FB_CATS[cat],
                       txt + "\n\nFrom " + (cu.get("name") or "") + " · LC-" + str(cu.get("cno") or "") + " · " + (cu.get("phone") or "") + (" · " + "★" * rating if rating else "")
                       + ("\nResponsible: " + users.get(resp, {}).get("name", "") if resp else ""))
            # v3.6: the new message has its own key (the client's list of messages is also called "feedback")
            return h.send_json(dict(me_payload(c, cu), new_feedback=f))
    return h.err("Unknown address", 404)


def link_by_code(c, code_):
    return next((x for x in S.all_docs(c, "paylinks") if x.get("code") == str(code_ or "").upper()), None)


def pay_post(h, p, b):
    with S.conn() as c:
        cfg = pay_cfg(c)
    if p == "/api/pay/start":
        phone = norm_phone(b.get("phone"))
        if not ok_phone(phone):
            raise ValueError("Type the MoMo number that pays, like 0772 123 456.")
        with S.LOCK, S.conn() as c:
            lk = link_by_code(c, b.get("code"))
            if not lk or lk.get("status") not in ("open", None):
                raise ValueError("This payment link is closed. Ask La Cadie for a new one.")
            amt = amount_ok(lk.get("amount") or b.get("amount"))
            cust = None
            for x in S.all_docs(c, "customers"):
                if norm_phone(x.get("phone")) == phone and x.get("status") != "void":
                    cust = x
                    break
            if not cust:
                nm = " ".join(str(b.get("name") or "").split())[:60] or ("Client " + phone)
                cust = {"id": "c" + secrets.token_hex(6), "name": nm, "phone": phone, "ctype": "individual", "heads": 1, "ts": now(), "by": "Payment link", "cno": S.next_cno(c)}
            ensure_card(c, cust)
            then = {}
            if lk.get("kind") == "service" and lk.get("svc"):
                then["svc"] = dict(lk["svc"], list=amt, label=lk.get("title") or lk["svc"].get("label"))
        w = new_entry(cust, "topup", amt, payer=phone, then=then, link_id=lk["id"], label=lk.get("title") or "Payment link", by="Payment link")
        return h.send_json(start_collection(h, w))
    if p == "/api/pay/demo_confirm":
        if cfg["mode"] != "demo":
            raise PermissionError("Only the practice copy confirms payments on the screen.")
        pin = str(b.get("pin") or "")
        if not (pin.isdigit() and 4 <= len(pin) <= 5):
            raise ValueError("Type a 4 or 5 digit PIN (practice: any digits).")
        with S.LOCK, S.conn() as c:
            w = S.get_doc(c, "wallet", b.get("ref"))
            if not w:
                raise ValueError("Payment not found.")
            if b.get("cancel"):
                w = settle(c, w, False, {"why": "Cancelled on the phone"})
            else:
                w = settle(c, w, True, {"txn": "DEMO" + code(8), "paid_with": "Practice PIN"})
            return h.send_json({"entry": pub_entry(w)})
    if p == "/api/pay/manual_txn":
        txn = "".join(ch for ch in str(b.get("txn") or "") if ch.isalnum())[:30]
        if len(txn) < 6:
            raise ValueError("Type the transaction ID from the MoMo message (at least 6 letters or digits).")
        with S.LOCK, S.conn() as c:
            w = S.get_doc(c, "wallet", b.get("ref"))
            if not w or w.get("status") != "pending":
                raise ValueError("This payment is not waiting for a transaction ID.")
            for o in S.all_docs(c, "wallet", "AND data LIKE ?", ('%' + txn + '%',)):
                if o.get("txn") == txn and o["id"] != w["id"]:
                    raise ValueError("This transaction ID was already used for another payment.")
            w["txn"] = txn
            S.put_doc(c, "wallet", w)
            send_alert(c, "momocheck", "La Cadie · check MoMo " + money(w["amount"]),
                       (w.get("name") or "") + " says they paid " + money(w["amount"]) + " to " + cfg["owner_momo"] + "\nTransaction ID " + txn + " from " + (w.get("payer") or w.get("phone") or "") + "\nConfirm it on the Client wallets page.")
            note(c, "Check MoMo · " + (w.get("name") or "") + " says they paid " + money(w["amount"]),
                 "Transaction ID " + txn + " from " + (w.get("payer") or w.get("phone") or "") + " to " + cfg["owner_momo"] + ". Confirm it on the Client wallets page.", "momocheck", w["id"])
            return h.send_json({"entry": pub_entry(w)})
    return h.err("Unknown address", 404)


def staff_post(h, p, b, u):
    who = u.get("name") or "Staff"
    office = u["role"] in ("director", "accountant")
    with S.LOCK, S.conn() as c:
        if p == "/api/desk/charge":
            cust = S.get_doc(c, "customers", b.get("cust_id"))
            if not cust:
                raise ValueError("Client not found.")
            svc = b.get("sale") or {}
            amt = round(float(svc.get("amount") if svc.get("amount") is not None else svc.get("list") or 0))
            if amt <= 0:
                raise ValueError("Choose what the client is paying for.")
            bal = balance(wallet_of(c, cust["id"]))
            if bal < amt:
                raise ValueError("Only {} is in {}'s wallet: {} is needed. Top up first or take cash at the till.".format(money(bal), cust.get("name"), money(amt)))
            s = make_sale(c, cust, {k: svc.get(k) for k in ("fac", "kind", "label", "list", "cost", "heads", "mins", "band", "venue", "event")}, amt, who, svc.get("note") or "", svc.get("booking_id"))
            w = new_entry(cust, "charge", -amt, status="done", sale_id=s["id"], fac=s["fac"], label=s["label"], by=who)
            S.put_doc(c, "wallet", w)
            s["wallet_id"] = w["id"]
            S.put_doc(c, "sales", s)
            return h.send_json({"sale": s, "entry": w, "balance": bal - amt})
        if p == "/api/desk/use_hold":
            w = S.get_doc(c, "wallet", b.get("id"))
            if not w:
                raise ValueError("Prepaid amount not found.")
            s = use_hold(c, w, who, b.get("heads"))
            return h.send_json({"sale": s, "entry": w, "booking": S.get_doc(c, "bookings", w["booking_id"]) if w.get("booking_id") else None})
        if p == "/api/desk/release":
            w = S.get_doc(c, "wallet", b.get("id"))
            if not w:
                raise ValueError("Not found.")
            if not office and w.get("booking_id"):
                raise PermissionError("Cancel the booking instead (the money then goes back to the wallet).")
            release_hold(c, w, who, b.get("why") or "Released at the desk")
            if w.get("booking_id"):
                bk = S.get_doc(c, "bookings", w["booking_id"])
                if bk and bk.get("status") == "booked":
                    bk["hold"] = None
                    bk["wallet"] = False
                    bk["note"] = ((bk.get("note") or "") + " · wallet money released by " + who).strip(" ·")
                    S.put_doc(c, "bookings", bk)
            return h.send_json({"entry": w})
        if p == "/api/desk/use_ticket":
            t, card = find_ticket(c, b.get("code"))
            if not t and card:
                raise ValueError("Card C-{} is not activated. Send the client to the cash point to pay first.".format(str(card.get("no")).zfill(4)))
            if not t:
                raise ValueError("No ticket with this code.")
            if t.get("status") == "void":
                raise ValueError("This ticket was cancelled by the office.")
            if t.get("status") == "used":
                raise ValueError("Already used at {} by {} ({}). Do not let them in twice.".format(str(t.get("used_ts"))[11:16], t.get("used_by"), S.nice_day(str(t.get("used_ts"))[:10])))
            if t.get("valid_to") and t["valid_to"] < today():
                raise ValueError("This ticket was for {} and has expired.".format(S.nice_day(t["valid_to"])))
            used_ts = now()
            if b.get("offline_ts"):  # scanned while the internet was off: keep the real time of the scan
                try:
                    if abs((dt.datetime.fromisoformat(b["offline_ts"]) - dt.datetime.now()).days) < 2:
                        used_ts = b["offline_ts"][:19]
                except ValueError:
                    pass
            t.update(status="used", used_ts=used_ts, used_by=who, used_heads=int(b.get("heads") or t.get("heads") or 1), offline=bool(b.get("offline_ts")) or None)
            S.put_doc(c, "tickets", t)
            return h.send_json({"ticket": t})
        if p == "/api/desk/undo":
            return h.send_json(undo(c, b, who, office))
        if p == "/api/desk/topup":
            cust = S.get_doc(c, "customers", b.get("cust_id"))
            if not cust:
                raise ValueError("Client not found.")
            amt = amount_ok(b.get("amount"))
            method = "cash" if b.get("method") != "momo" else "momo"
            ensure_card(c, cust)
            w = new_entry(cust, "topup", amt, method=method, label="Top-up at La Cadie", by=who, txn=str(b.get("ref") or "")[:30] or None)
            S.put_doc(c, "wallet", w)
            w = settle(c, w, True, {"confirmed_by": who, "txn": w.get("txn")})
            return h.send_json({"entry": w, "balance": balance(wallet_of(c, cust["id"]))})
        if p == "/api/desk/verify":
            cust = S.get_doc(c, "customers", b.get("cust_id"))
            if not cust:
                raise ValueError("Client not found.")
            cust.setdefault("app", {}).update(verified=True, verified_by=who, verified_ts=now())
            S.put_doc(c, "customers", cust)
            return h.send_json({"ok": True})
        if p == "/api/desk/reset_pin":
            if not office and u["role"] != "attendant":
                raise PermissionError("Not allowed.")
            cust = S.get_doc(c, "customers", b.get("cust_id"))
            pin = str(b.get("pin") or "")
            if not cust or not pin_ok(pin):
                raise ValueError("Choose a 4-digit PIN.")
            if not c.execute("SELECT 1 FROM client_auth WHERE cust_id=?", (cust["id"],)).fetchone():
                raise ValueError("This client has no app account yet.")
            c.execute("UPDATE client_auth SET pin=? WHERE cust_id=?", (S.hash_pin("c:" + pin), cust["id"]))
            c.execute("DELETE FROM client_sessions WHERE cust_id=?", (cust["id"],))
            FAILS.pop(norm_phone(cust.get("phone")), None)
            return h.send_json({"ok": True})
        if p == "/api/wallet/confirm":
            if not office:
                raise PermissionError("Only the director or the accountant confirms MoMo payments.")
            w = S.get_doc(c, "wallet", b.get("id"))
            if not w:
                raise ValueError("Not found.")
            w = settle(c, w, bool(b.get("ok")), {"confirmed_by": who, "why": b.get("why") or "Not found on the MoMo statement", "txn": w.get("txn")})
            return h.send_json({"entry": w})
        if p == "/api/wallet/refund":
            if u["role"] != "director":
                raise PermissionError("Only the director can refund wallet money.")
            cust = S.get_doc(c, "customers", b.get("cust_id"))
            if not cust:
                raise ValueError("Client not found.")
            amt = amount_ok(b.get("amount"), 1)
            if balance(wallet_of(c, cust["id"])) < amt:
                raise ValueError("The wallet has less than that.")
            w = new_entry(cust, "refund", -amt, status="done", method="cash" if b.get("method") != "momo" else "momo", label="Refund", note=str(b.get("note") or "")[:120], by=who)
            S.put_doc(c, "wallet", w)
            refund_journal(c, w)
            return h.send_json({"entry": w})
        if p in ("/api/wallet/alertcfg", "/api/wallet/alerttest"):
            if u["role"] != "director":
                raise PermissionError("Only the director can change the phone alerts.")
            a = alert_cfg(c)
            if p == "/api/wallet/alerttest":
                res = send_alert(c, "test", "La Cadie test alert", "This is how a complaint will look on your phone.\n\nComplaint FB-0000 · Cleanliness\nThe shower near the turf was not working this evening.\nFrom Kevin Okello · LC-1001 · 0772 111 222", wait=True)
                return h.send_json({"result": res or ["Nothing is switched on yet: tick Push or Email and save first."]})
            for k in ("ntfy_topic", "ntfy_server", "email_from", "email_to", "smtp_host"):
                if b.get(k) is not None:
                    a[k] = str(b[k]).strip()[:200]
            if b.get("email_pass") and not str(b["email_pass"]).startswith("•"):
                a["email_pass"] = str(b["email_pass"]).replace(" ", "")[:64]
            for k in ("ntfy_on", "email_on"):
                if b.get(k) is not None:
                    a[k] = bool(b[k])
            if isinstance(b.get("on"), dict):
                a["on"] = {k: bool(v) for k, v in b["on"].items() if k in ("feedback", "appbook", "momocheck")}
            if b.get("smtp_port"):
                a["smtp_port"] = int(b["smtp_port"])
            c.execute("INSERT OR REPLACE INTO meta VALUES ('alert_cfg', ?)", (json.dumps(a),))
            return h.send_json(dict(masked_alerts(a), log=ALERT_LOG[:8]))
        if p == "/api/wallet/paycfg":
            if u["role"] != "director":
                raise PermissionError("Only the director can change the payment settings.")
            cfg = pay_cfg(c)
            if b.get("mode") in ("demo", "manual", "mtn", "pesapal"):
                if b["mode"] == "demo" and not S.ARGS.demo:
                    raise ValueError("Practice mode is only for the practice copy.")
                cfg["mode"] = b["mode"]
            for k in ("owner_momo", "owner_name", "public_url"):
                if b.get(k) is not None:
                    cfg[k] = str(b[k]).strip()[:120]
            for grp in ("mtn", "pesapal"):
                for k, v in (b.get(grp) or {}).items():
                    if k in cfg[grp] and v is not None and not str(v).startswith("•"):
                        cfg[grp][k] = str(v).strip()
                        if k in ("key", "secret", "user", "env", "base"):
                            TOKENS.pop("mtn" if grp == "mtn" else "pp", None)
                            if grp == "pesapal" and k in ("env", "base", "key"):
                                cfg["pesapal"]["ipn_id"] = ""
            save_cfg(c, cfg)
            return h.send_json(masked_cfg(cfg))
    return h.err("Unknown address", 404)


def mtn_hook(h, b):
    """MTN calls this when the client approves or declines. The body is not trusted: the status is asked from MTN again."""
    ext = str((b or {}).get("externalId") or "")
    ref = str((b or {}).get("referenceId") or h.headers.get("X-Reference-Id") or "")
    with S.conn() as c:
        w = S.get_doc(c, "wallet", ext) if ext else None
        if not w and ref:
            w = next((x for x in S.all_docs(c, "wallet", "AND data LIKE ?", ('%' + ref + '%',)) if x.get("provider_ref") == ref), None)
    if w:
        check_status(w["id"])
    return h.send_json({"ok": True})


def pesapal_hook(h, q):
    g = lambda k: (q.get(k) or [""])[0]
    tracking, ref = g("OrderTrackingId"), g("OrderMerchantReference")
    if ref:
        check_status(ref)
    return h.send_json({"orderNotificationType": g("OrderNotificationType") or "IPNCHANGE", "orderTrackingId": tracking, "orderMerchantReference": ref, "status": 200})


# ---------------------------------------------------------------- the server's /api/load gets these too
def load_extra(c, f):
    cut = (dt.date.today() - dt.timedelta(days=120)).isoformat()
    tickets = [t for t in S.all_docs(c, "tickets") if t.get("date", "") >= min(f, cut) or t.get("status") == "issued"]
    return {"wallet": S.all_docs(c, "wallet"), "tickets": tickets, "paylinks": S.all_docs(c, "paylinks"), "qrcards": S.all_docs(c, "qrcards"),
            "feedback": sorted(S.all_docs(c, "feedback"), key=lambda x: x.get("ts", ""))[-400:], "app_clients": app_clients(c), "pay": public_cfg(pay_cfg(c))}


def guard_put(c, u, tbl, old, row):
    """Rules for the new tables when they are saved through /api/put. Returns an error message or None."""
    director = u["role"] == "director"
    if tbl == "wallet":
        return "Wallet money only moves through a top-up, a check-in or the director's refund."
    if tbl == "paylinks" and u["role"] not in ("director", "accountant"):
        return "Only the director or the accountant makes payment links."
    if tbl == "qrcards" and u["role"] not in ("director", "accountant"):
        return "Only the director or the accountant prints QR cards."
    if tbl == "tickets":
        if old and not director:
            return "Only the director can change a ticket that was issued."
        if not old and row.get("card"):
            busy = [t for t in S.all_docs(c, "tickets", "AND data LIKE ?", ('%' + str(row["card"]) + '%',)) if t.get("card") == row["card"] and t.get("status") == "issued" and t.get("id") != row.get("id")]
            if busy:
                return "This card is already active (ticket T-{}). Check it in at the till first, or use another card.".format(busy[0].get("short"))
        if not old:
            row["status"] = "issued"
            for t in S.all_docs(c, "tickets", "AND data LIKE ?", ('%' + str(row.get("code")) + '%',)):
                if t.get("code") == row.get("code"):
                    return "Ticket code already used. Try again."
    if tbl == "sales" and not old and row.get("pay") == "wallet":
        return "A wallet payment is made on the Desk page (it checks the wallet balance)."
    if tbl == "customers" and old:
        for k in ("qr", "chk", "app", "email"):  # the card's secret code and app account stay as the app made them
            if old.get(k) is not None:
                row[k] = old[k]
    if tbl == "bookings":
        on_booking_saved(c, old, row)
        if old and old.get("hold") and not director and row.get("amount") is not None and row.get("amount") != old.get("amount"):
            return "This booking was paid from the client's wallet: only the director can change its amount."
    return None
