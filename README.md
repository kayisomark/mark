# La Cadie Sports · v3.6.0

Simple till and director's dashboard for **Football Turf, Basketball Court, Aerobics Classes and Events & Venue Hire** at La Cadie Sports & Leisure Park, Kitende.

- `/app`: phone till for the attendant (PIN login): sales, member check-ins and top-ups, turf timers with a start time, venue hire, expenses (account-expense types marked for the till), end-of-day PDF report, events & flyers
- `/`: director's and accountant's dashboard (username + password): analytics, balances owed, team invoices, owner's equity, customer cards, sales register, customers, memberships (31 days), calendar, expenses (edit/cancel, expense types), bookings, journal entries, chart of accounts, approvals, accounting setup, reports (end of day, profit & loss, cash book, account expense report, chart of accounts, memberships & bookings), phone setup QR, prices & staff
- `/client`: **the La Cadie client app** (v3.5): clients sign up with their phone number and a 4-digit PIN, top up a wallet, book, pay ahead, show a QR card and send feedback. Free web app: Add to Home Screen on iPhone or Android.
- `/desk` and `/q/<code>`: **check-in desk** for attendants (till PIN): scan a client card or a cash point ticket, cash point tickets, cash top-ups
- `/pay/<code>`: **payment links** the director shares on WhatsApp
- No extra packages: Python standard library + SQLite only.


## What is new in v3.6.0: one-scan check-in, reusable QR cards, phone alerts
- **Feedback on WhatsApp fixed**: the message now carries the client's actual complaint (it showed "undefined").
- **One scan = checked in** (Desk): each till chooses its activity once (*This till: …*). Scanning a client's card uses today's booking, a paid-ahead item or a membership first, otherwise takes the till's activity from the wallet. A 10-second **Undo** reverses it (server allows 3 minutes, own scans only). Tickets and cards also check in on the first scan.
- **Reusable QR cards** (Cash point tickets page): print numbered cards (24 per A4, cut and laminate). The cash point scans or types a card number and takes the money: the card is activated. The till scan lets the person in and frees the card for the next client. Lost cards can be blocked.
- **Small paper tickets**: 58 mm receipt-printer layout; optional automatic printing of each paper ticket.
- **Till keeps the cash point codes**: tickets scanned while the internet is off are checked on the phone and sent when it is back (refusals are shown). *Paid at the cash point · not yet in* list per activity. Unrecognised or unpaid codes are counted and reported to the director.
- **Phone alerts with the full text** for complaints, app bookings and MoMo payments to confirm: free push notifications (ntfy app) and/or email (Gmail), plus pop-ups on an open dashboard. Settings on *Client app & pay links*.
- The black window lists the WiFi address first and warns about VPNs.

## What is new in v3.5.0: client app, wallets, QR check-in, cash point, payment links
Everything from v3.4.0 stays exactly as it was. New:
- **Client app** (`/client`, `/join`): sign up by phone + PIN. A client already on the register keeps the same card number (LC-…). Wallet balance, digital card (front: name, balance, QR; back: phone, card number, check code), bookings at La Cadie rates (pay from the wallet or at the till), *Pay ahead*, feedback/complaints with one-tap WhatsApp to the manager and the director.
- **Client wallets** (dashboard page): every top-up, use, hold and refund; MoMo payments to confirm; a money-flow picture; refunds (director). Accounting: top-ups go to **2150 Client Wallets** (journal written automatically); money used becomes a sale paid by `wallet` (Dr 2150, Cr 4000). Wallet money is never counted as cash at hand.
- **Desk** (`/desk`): scan the client's QR (phone Camera app opens `/q/<code>`) or type the card number / check code / name → pay from the wallet and check in, use a booking or prepaid service (turf timer starts), member check-in, verify the phone at the first visit, reset an app PIN.
- **Cash point tickets**: the cash point takes the money once and gives a QR ticket; the till scans it to let the person in (a second scan is refused). Dashboard page **Cash point tickets** reconciles money taken, tickets and check-ins day by day.
- **Payment links** (dashboard page *Client app & pay links*): any amount or a fixed price for a service; the client types a number and approves. Pay modes: *Practice* (simulated PIN, practice copy only), *Manual MoMo to the owner's number* (free, the accountant confirms the transaction ID), *MTN MoMo Collection API* (PIN prompt, automatic; needs MTN business onboarding and keys), *Pesapal* (needs a Pesapal merchant account). Keys are kept on the server only.
- **Feedback & complaints** page: assign a responsible person per area, reply (the client sees it in the app), WhatsApp the client, manager or director.
- New code: `clientapp.py` (server), `static/client.*`, `static/desk.*`, `static/pay.html`, `static/wallet.js`.


## What is new in v3.4.0: clean up mistakes with clicks
- **Find duplicates** (Sales register, director): finds receipts saved more than once (same day, customer, item and amount, less than 3 minutes apart) and payments still counting on a cancelled invoice. The copies are ticked for you (the first one is kept); press **Cancel ticked**.
- **Tick and cancel many receipts at once** in the Sales register (tick boxes + one reason), and **Bring back** cancelled receipts (one or many). Every change keeps its history (who, when, why). A backup is saved before every bulk cancel.
- **Cancelling an invoice** asks: *Also cancel its N payments (UGX X)?* One click cancels both. A cancelled invoice that still has payments counting shows a red warning with a **Cancel these payments** button.
- **No more repeated payments:** *Record payment* locks after the first click until the save is finished; the system checks what is really still owed before saving; the server refuses the same payment twice within 2 minutes, any payment on a cancelled invoice, and any payment above what is left on an invoice.
- A cancelled payment on a cancelled invoice cannot be brought back by mistake.

## Run on a computer
```
python server.py            # real system   -> http://localhost:8097
python server.py --demo     # practice copy -> http://localhost:8098  (director boss / lacadie123, accountant accounts / lacadie123, PIN 1234)
```

## Host on PythonAnywhere
WSGI file:
```python
import os, sys
path = '/home/YOURNAME/lacadie-sports'
if path not in sys.path:
    sys.path.insert(0, path)
os.environ['LCS_DATA'] = '/home/YOURNAME/lacadie-data'
os.environ['LCS_DEMO'] = '0'          # '1' = practice copy with example data
os.environ['TZ'] = 'Africa/Kampala'
from wsgi import application
```
Update after changes: `cd ~/lacadie-sports && git fetch && git reset --hard @{u}`, then **Reload** on the Web tab.
The database lives outside the code folder (`LCS_DATA`), so updates never touch the data.
On first start, v2.2 moves active memberships to 31 days from the day they were paid and adds the new settings (expense types, owners' WhatsApp numbers, venue prices) without changing existing prices.

## Start fresh (v2.3)
Dashboard → Prices & staff → **Start fresh: delete all practice data** (director only, needs the director's password and the word DELETE).
Deletes sales, memberships, bookings, timers, expenses, alerts, event messages and (optionally) customers and other staff.
Keeps prices, expense types, owners' numbers and the director's login. A backup copy is saved first in `LCS_DATA/backups`.

## What is new in v3.3.0: part payments, card numbers, invoices, owner's equity
- **Part payments, every facility**: on the till tap *Paying only part now?* and type what was paid. The rest is a **balance owed**.
  The director gets an alert; the till shows **Balances to collect** (Today tab, red number on the tab, banner on the Sale screen) with *Collect* and a WhatsApp *Remind*.
  When that customer is picked again, a red box shows what they owe with a *Collect* button. The director's **Balances owed** page lists everyone who owes:
  remind on WhatsApp, **Ask attendant** (it appears in the attendant's Messages), or record a payment made at the office (any date, cash / mobile money / bank).
  A sale entered earlier as a "discount" can be changed into a balance owed: Sales register → the sale → *Correct this entry* → *Customer must pay in total*.
- **Card numbers for everyone**: each customer (walk-in, member or team) gets a number **LC-1001, LC-1002…** when first registered (the server hands them out, so two phones never give the same one).
  Customers already in the system were numbered once, in the order they were registered.
  A nice **membership card / team card / daily card** picture with the big number, name, facilities, dates and a QR code: send it to the customer's **WhatsApp** from the receipt after the first sale,
  from Members → *Card* on the till, or from the dashboard (Customers & cards → card button, or **Send cards…** one by one to everyone already registered).
- **Search fixed**: searching a name on the till (check-in, Members) used to show everyone. Now every search finds names (also misspelt: *Abubakar* finds *Abubekor*),
  phone numbers and **card numbers** (type 1023 or LC-1023). The till's Members tab has *All customers*; the sale form has *Search the register*.
- **Basketball days left** like aerobics: "**20 days left**" with a bar, on the till and in the dashboard's membership register (new *Days left* column).
  Memberships now count 31 days from the **first day** (the till asks for it, so back-log entries start on the real day). On the dashboard, moving the first day moves the last day with it.
  The update corrected the memberships whose first day had been changed by hand but whose last day was still counted from the day they were typed in.
- **Football Turf custom price**: a *Custom price* choice (icon) on the turf screen: name, phone, individual / group / school / club, number of people, day, start time, how long and the amount.
  The money is recorded and the **director approves** the price (Approvals), or sets the right one: any difference becomes a balance for the attendant to collect.
- **Team check-in on the turf**: teams on a monthly invoice appear under *Team check-in*; checking in starts the turf timer (no money taken, it is on the invoice).
- **Invoices** (director and accountant): for teams that pay for 31 days at a time. Choose the facility, the start date (31 days count from it, whether they play or not), what they play, the price lines,
  and any first part payment. A colourful **PDF invoice** with the La Cadie logo, the 31 days as a strip, a paid-vs-balance ring, payments received, other unpaid balances and how to pay.
  **Send PDF on WhatsApp** (phone: share sheet → WhatsApp; computer: the PDF is saved and the team's WhatsApp chat opens with the summary).
  2 days before the 31 days end the director is told; **Auto-generate** fills in the next month (editable) and links it to the previous one.
- **Owner's equity** (dashboard page + a card on the Overview): credit the money the owner puts in, record what it buys (sand, cement, floodlights… or any expense), see the **balance left**,
  a budget plan (planned vs spent), what it was spent on and a statement like a bank account. Accounting: Dr 1020 Owner's Equity Fund / Cr 3000 Owner's Capital;
  spending Dr the asset or expense / Cr 1020. **1020 Owner's Equity Fund** can also be chosen as *Paid from* on the Expenses page.
- Reports: **Balances owed** and **Owner's equity statement** (PDF / Excel). The end of day report lists part payments and balances collected.
- Accounting: a part payment posts the full price as income and the unpaid part to 1100 Accounts Receivable; balance and invoice payments clear 1100. Invoices are income on the day they are issued.

## What is new in v3.2.0: Cash at hand, cash at bank, available cash
- **Money flow**: cash sale → **cash at hand** (with the attendant) → banked → **cash at bank** → bank spending. **Available cash = at hand + at bank.**
- **Till · Today**: a *Cash at hand* card: brought forward from previous days (not banked) + today's cash at hand (cash in − expenses paid from it) − banked = cash at hand now. Bar to the banking reminder (default UGX 500,000). **I banked money**: amount + deposit slip number; the rest stays at hand and is carried to the next day. The director gets an alert.
- **Till payments**: cash only for now. Mobile money, card and bank show but are switched off.
- **End of day report** (till screen, PDF, WhatsApp): *Today's cash at hand* (this day only) and *Cash at hand including previous days* (brought forward, minus banking), plus cash at bank and available cash.
- **Dashboard · Overview**: *Cash position* section under "Where the money went": three tiles with sparklines, the period flow (cash in → paid from cash → banked → bank spending) and a balance chart.
- **Dashboard · Bank & cash** (director + accountant): balances now, **Spend from the bank** (salaries, bank dues… it comes off cash at bank, never the till), record banking, starting balances / owner's capital, banking reminder amount, deposits list (correct / cancel with history), bank spending list. Any expense with *Paid from: 1015 Bank* also comes off cash at bank.
- **Reports · Cash ledger**: end of days for any period: day's cash at hand, brought forward, banked (with slip numbers), cash at hand carried forward, bank in / spending, cash at bank, available cash; when money moved to the bank. PDF and **Excel (.xlsx)** with real numbers and dates.
- **La Cadie photos** (director + accountant): gallery for functions and flyers. Each photo is shrunk to about 300 KB in the browser; the server keeps at most 40 (about 12 MB) in `LCS_DATA/photos`. The attendant can pick them for flyers on the till.
- Accounting: a deposit posts Dr 1015 Bank, Cr 1000 Cash on Hand. Starting balances post against 3200 Opening Balance Equity (or 3000 capital / 4900 other income).

## What is new in v3.1.1: Cash at hand on the end of day report
- The attendant's end of day report (till screen, PDF, WhatsApp summary) now ends with **CASH AT HAND** = money in − expenses typed in that day, per facility and for the whole day, instead of net profit. The director checks it against the money handed over.
- Direct costs (cost prices) are no longer subtracted on the end of day report. The dashboard, profit & loss and the accountant's reports still use them for net profit, as before.

## What is new in v3.1: Import from Excel
- Dashboard → **Import from Excel** (director; the accountant imports Expenses and Journal entries).
- Download the **mother Excel**: empty, or filled with everything already in the system. Sheets: Customers, Sales, Bookings & events, Memberships, Expenses, Journal entries, plus a "Start here" guide and the drop-down Lists (from your prices and chart of accounts).
- Rows without an ID are added; rows with an ID correct that record (history kept). Nothing is deleted: Status → Cancelled.
- Preview before saving: new / corrected / no change / problems, with every correction listed (old → new) and every problem row explained.
- Packages and 31-day memberships make their membership; member check-ins use a session; booking payments make the sale; new customers join the register; cost prices come from the price list.
- Importing the same file again is safe (rows already imported are recognised). A backup is saved in `LCS_DATA/backups` before every import.

## What is new in v3.0
- **Director corrects any till entry** from the dashboard: sales (date, time, customer, facility, item, amounts, payment), memberships, bookings, timers and expenses. Every correction keeps a history of who changed what.
- **Football Turf start time**: choose the time the game starts; the timer counts the chosen duration from that time.
- **Chart of accounts** from the La Cadie expense list: Expense category → Account-expense type (with codes) → details → For (facility).
  The till shows only the types marked *Till* (Manager column); the director and accountant see all. A type chosen on the till is filed under its category automatically.
- **Accountant login** (Prices & staff → Add a staff login → role Accountant): expenses, journal entries, chart of accounts, bookings, reports. Cannot change prices, staff or approvals.
- **General expense entry** on the dashboard with the full cascade, paid from (cash, petty cash, mobile money, bank, payable) and receipt reference.
- **Accounting setup** (director): add or rename categories and account-expense types, set codes, choose which show on the till.
- **Reports**: Account expense report (codes, categories, totals) and Chart of Accounts (From/To/Facility, group totals, click a balance to see the entries).
- **Bookings** page for the director and accountant.
- Facilities renamed everywhere: Football Turf, Basketball Court, Aerobics Classes, Events & Venue Hire.
- Upgrading from v2.x keeps all data; old expenses are matched to their new account codes automatically.
