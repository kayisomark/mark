# How to update La Cadie Sports to v3.6.0

About 10 minutes. **Your data stays where it is.** This update works on top of v3.4.0 (what is live now) or v3.5.0. It contains v3.5 and v3.6 together: the client app, wallets, desk, cash point tickets, payment links, reusable QR cards and phone alerts. Nothing old is removed.

## 1. Put the changed files on GitHub
1. Unzip `LaCadie_v3.6.0_changed_files.zip`. Inside is the folder `lacadie-sports` with ONLY the new and changed files.
2. Open your La Cadie repository on github.com → **Add file → Upload files**.
3. Open the `lacadie-sports` folder, select **everything inside it** (`server.py`, `clientapp.py`, `wsgi.py`, `README.md`, `HOW_TO_UPDATE.md` and the `static` folder) and drag it onto the page. GitHub replaces files with the same name and keeps all the others.
4. Write `v3.6.0` at the bottom and click **Commit changes**.

## 2. Update PythonAnywhere
1. **Bash console**:
   ```
   cd ~/lacadie-sports && git fetch && git reset --hard @{u}
   ```
2. **Web** tab → green **Reload**.
3. Dashboard bottom left shows **v3.6.0**. Phones: close the till completely and open it again.

## 3. Set up (director, once)
1. **Client app & pay links** → *How clients pay*: starts on **MoMo to the owner's number** (free). Check the number and the name.
2. Same page → **Phone alerts**: tick *Push notification*, install the free **ntfy** app on the director's and manager's phones and subscribe to the topic shown. Optionally fill the Gmail part for email. Press **Send a test alert**.
3. Same page → *Who is told about feedback*: manager's and director's WhatsApp, the responsible person per area → **Save**. Print the **Join the app** poster.
4. **Cash point tickets** page → **Print new cards** (e.g. 48). Cut, laminate if possible, keep them at the cash point.
5. Each attendant phone: till → scan button (**Desk**) → tap **This till: … Change** → choose its activity.

## Everyday use
- **Client with the app**: scan the QR (phone Camera, or the Scan button on Android) → checked in. Wrong person? **Undo** within 10 seconds.
- **Cash point with a card**: Desk → Cash point → type or scan the card number → activity → **Take … · activate card** → give the card. The till scans it, keeps it and returns it to the cash point.
- **Cash point with paper**: same without a card → **Print** (58 mm receipt printer) or WhatsApp the ticket.
- **End of day**: Cash point tickets → *Daily reconciliation*; Desk → Today → *Scans not recognised*.
- **MoMo to the owner's number**: Client wallets → *MoMo payments to confirm*.
