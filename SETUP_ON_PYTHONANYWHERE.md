# Put La Cadie v3.6 on a PythonAnywhere account (new place, or replacing another system)

A free account has ONE website: `NAME.pythonanywhere.com`. Pointing it at La Cadie takes the old system on that account offline, so back that up first.

## Before
1. Back up the old system on that account (Files tab → download its database files).
2. Download La Cadie's latest data: log in as director on the current La Cadie site → download the backup (`.db` file). Skip for a fresh start.
3. Upload this whole folder to your private GitHub repository `lacadie-sports` (Add file → Upload files → drag everything inside this folder → Commit).

## On PythonAnywhere
4. Bash console:
   ```
   git clone https://github.com/YOUR-GITHUB-NAME/lacadie-sports.git
   mkdir -p ~/lacadie-data
   ```
   Private repository: the password is a GitHub token (GitHub → Settings → Developer settings → Personal access tokens → Fine-grained → only `lacadie-sports`, Contents: Read).
   Or: GitHub → Code → Download ZIP → upload in the Files tab → `unzip lacadie-sports-main.zip && mv lacadie-sports-main lacadie-sports`
5. Files tab → `/home/NAME/lacadie-data` → upload the La Cadie `.db` and rename it to **lacadie_sports.db** (skip for a fresh start: the first visit then asks you to create the director's login).
6. Web tab (your web app, or *Add a new web app → Manual configuration → Python 3.10+*):
   Source code and Working directory = `/home/NAME/lacadie-sports`; Virtualenv empty; delete old Static files rows.
7. Click the WSGI configuration file, replace everything with (change NAME twice), save:
   ```python
   import os, sys
   path = '/home/NAME/lacadie-sports'
   if path not in sys.path:
       sys.path.insert(0, path)
   os.environ['LCS_DATA'] = '/home/NAME/lacadie-data'
   os.environ['LCS_DEMO'] = '0'
   os.environ['TZ'] = 'Africa/Kampala'
   from wsgi import application
   ```
8. **Reload** → open `https://NAME.pythonanywhere.com` → bottom left shows v3.6.0.

## After
9. Phones: open `https://NAME.pythonanywhere.com/app` on each till phone and add it to the home screen. Reprint the "Join the app" poster, remake payment links, and print QR cards only now (they carry the address).
10. Use only one La Cadie site from now on, so the data does not split.
11. Every 3 months: Web tab → "Run until 3 months from today".
12. Later updates: `cd ~/lacadie-sports && git fetch && git reset --hard @{u}` → Reload.
