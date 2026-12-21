# MCX Monitoring Utility (OTR & Peak Margin)

Monitors MCX Order-to-Trade Ratio (OTR) reports for the RMS team. It polls MCX SFTP, validates each report, reads the OTR that MCX reports for every trader, detects status changes, and notifies traders and RMS by email and Telegram. A React dashboard (Tailwind CSS + shadcn/ui) shows the results behind a login.

**Current scope: MCX only.** The dashboard shows MCX data only and the NSE Downloads pickup is off. The backend still parses NSE reports and keeps the NSE rules, so NSE can be turned back on later (see *Exchanges* below).

## Architecture

Two processes share data through locked JSON files in `storage/state/`:

```
MCX SFTP ─► Worker (app.workers.main)                          API (app.run_api, port 8185)
              ├─ ReportPoller      poll, stability check, download   ├─ /api/auth      login / logout / me
              ├─ ReportProcessor   validate, classify, alerts       ├─ /api/dashboard summary, report, traders
              ├─ NotificationDispatcher  email + Telegram, retries  ├─ /api/alerts    history, filters, retry
              └─ TelegramBotPoller /start /link /status /chatid      ├─ /api/reports   history, upload, download
                                                                    ├─ /api/contacts  emails, Telegram link codes
                         storage/state/*.json  ◄───────────────────►├─ /api/system    status, poll now, test send
                                                                    └─ /             built React dashboard
```

| Folder | Responsibility |
|---|---|
| `backend/app/core` | Settings (`.env`), logging with secret redaction, password hashing and session tokens |
| `backend/app/storage` | Cross-process file locks, atomic JSON writes, store registry |
| `backend/app/domain` | Pure logic: report parsing and validation, OTR bands, transition rules |
| `backend/app/services` | Report processing pipeline, contacts, Telegram linking, queries, retention, system status |
| `backend/app/notifications` | Delivery policy, message text, SMTP sender, Telegram client and bot, dispatcher |
| `backend/app/workers` | SFTP client, poller, worker entry point |
| `backend/app/api` | FastAPI app factory, auth dependencies, routes |
| `frontend/src` | `api/`, `context/` (auth), `hooks/`, `components/ui/` (shadcn/ui primitives), `components/` (feature parts), `pages/`, `lib/`, `utils/` |

## Business rules

- **Exchanges.** The dashboard asks the API for MCX only (`EXCHANGE` in `frontend/src/api/endpoints.js`) and has no exchange tabs. The API list endpoints still take `?exchange=MCX|NSE|BSE` (empty or `ALL` for every exchange). The upload dialog accepts only `USER_REPORT_*` files.
- **Report time.** The dashboard header and the *Latest MCX report* card show the time the OTR figures are for: the timestamp inside the report (`Trade Date`, e.g. `14:59:37`), plus the report slot from the file name (`_15-01`) and when the file was received.
- **Supported reports.** The format is recognised from the header, not the file name:
  - MCX `USER_REPORT_*.txt`: pipe-separated, one row per TM ID / User ID.
  - NSE `FAO_ORDER_TO_TRADE_RATIO_<DDMMYYYY>_<member>.csv`: `BROKER,DEALERID,ORDERS,TRADES,RATIO,OTR_DATE`. `BROKER` is stored as the member ID, `DEALERID` as the user, `ORDERS` as the orders counted for OTR, and `RATIO` as the OTR. The `Total` row is not a trader; it is checked against the dealer rows, and a mismatch is recorded as a warning on the report.
  - BSE: not supported until a sample report is available. The BSE tab shows no data until then.
- The OTR is taken directly from the `OTR` column of the MCX report (`RATIO` for NSE). The utility does not recalculate it. The other columns (Final, Total Trades and so on) are only shown on the dashboard.
- Bands (configurable): `NORMAL < 40`, `40 ≤ CAUTION < 50`, `50 ≤ WARNING ≤ 250`, `250 < CRITICAL < 500`, `COOLING_OFF ≥ 500`. CAUTION is an early nudge to reduce OTR before the first MCX charge band at 50. COOLING_OFF mirrors the MCX rule where a member's daily algo OTR of 500+ (with 10,000+ orders) blocks new orders for the first 15 minutes of the next trading day. The report OTR is indicative, so these alerts are early warnings, not exact penalty calculations.
- NSE bands (own defaults, override with `OTR_NSE_*`): `NORMAL < 40`, `40 ≤ CAUTION < 50`, `50 ≤ WARNING < 250`, `250 ≤ CRITICAL < 2000`, `COOLING_OFF ≥ 2000`.
- Penalty tab (`/api/penalty`): MCX and NSE (BSE shows "rules not set up"). Rules are in `backend/app/domain/penalty_rules.py`. Estimated OTR charge per exchange, member and trading day, from the latest report. Member OTR = summed orders for OTR / summed trades. Shown as one estimate: incremental slabs (only orders above 50 × trades, each slab of orders at its own rate). The figure with every order at the band rate is shown only as a maximum in the calculation. Each user gets a share in proportion to their orders. Estimates only; the exchange bill is final.
  - MCX: nil below 10,000 total orders or OTR ≤ 50; 1 paisa per order for OTR 50–250, 5 paise from 250; 15-minute cooling-off at 500+.
  - NSE (NSE/SURV/45016): no minimum orders; nil only below OTR 50; 2 / 10 / 15 / 20 / 25 paise for OTR 50–250 / 250–500 / 500–1000 / 1000–2000 / 2000+. Cooling-off (15 minutes) when OTR is 2000+ on 3 of the last 30 trading days; proprietary trading suspended for the first hour when charged on more than 10 of the last 30 trading days.
  - The 30-day counts come from `storage/state/otr_history.json`, a daily member OTR record kept for 60 trading days. A trading day is any day for which a report of that exchange was received, so the counts are only complete once 30 days of NSE reports have been loaded.
- A trader is identified by `(Exchange, TM ID, User ID)`, stored as `MCX|10001|30003`. The same IDs on two exchanges are two traders with separate contacts and Telegram links. Data stored before exchanges were added was upgraded to `MCX|…` keys once, at the first start (`storage/state/migrated_exchange_keys` marks it done).
- NSE reports have no names. A name entered on the Traders & Contacts page is used on the dashboard and in alerts. Mapping traders by NEAT ID is planned once the mapping data is available.
- Alerts are generated only when a trader's status changes: NORMAL→WARNING (Warning), any→CRITICAL (Critical), CRITICAL→WARNING (Downgrade), WARNING/CRITICAL→NORMAL (Recovery). The comparison uses the trader's last known status, including across trading days.

## Report handling

- MCX serves the reports from a Serv-U server. Port 22 (SFTP) is not open to this machine, so the worker uses FTPS on port 990 (`TRANSFER_PROTOCOL=ftps`, `SFTP_PORT=990`) with the same username and password. The TLS certificate is checked against the Windows certificate store. Set `TRANSFER_PROTOCOL=sftp` and `SFTP_PORT=22` if MCX opens SFTP later.
- The reports are in `Indicative_OTR/<DD-MM-YYYY>/`, with a new file every 30–60 minutes. `SFTP_REMOTE_DIR=Indicative_OTR` and `SFTP_DATE_FOLDER_FORMAT=%d-%m-%Y` point the worker there. It checks today's folder (India time) and the previous `SFTP_DATE_FOLDER_LOOKBACK_DAYS` days, so the last file before midnight is not missed. Leave `SFTP_DATE_FOLDER_FORMAT` empty if files are not in dated folders.
- MCX files are named `USER_REPORT_<TM ID>_<DDMMYYYY>_<HH-MM>.txt`. The worker takes the newest file matching `SFTP_FILE_GLOB` (default `USER_REPORT_*.txt`) for each TM ID and checks that its size and modified time stay the same for `SFTP_STABLE_WAIT_SECONDS` before downloading it. It verifies the downloaded size.
- The header must contain `Trade Date`, `TM ID`, `USER ID` and `OTR` (whitespace and case are ignored). A report is rejected if any row has the wrong field count, an empty TM or User ID, an OTR that is empty, not a number or negative, or a duplicate trader.
- A report replaces the dashboard rows only for the TM IDs it contains, so reports from different TMs do not overwrite each other.
- Files are identified by SHA-256. An identical file is never processed twice, including rejected ones.
- Accepted files go to `storage/processed/`, rejected files to `storage/rejected/`, and the latest valid report to `storage/latest/otr_latest.txt`. Files older than `RETENTION_DAYS` are deleted.
- A rejected report never replaces the last good data on the dashboard.
- The **Reports** page shows the fetch status: which file is being fetched now, the newest file on the server for each TM, and the result of the last check. Every report in the history has a **Download** button until retention removes the file.
- Reports can also be uploaded from the **Reports** page. Uploads go through the same pipeline, which is useful for testing before SFTP is set up.

- **Inbox folder.** Any supported report saved into `storage/inbox/` is processed by the worker within `INBOX_POLL_SECONDS`, once the file has stopped changing. Use it for files downloaded from the NSE member portal. Partial downloads (`.crdownload`, `.part`, `.tmp`) are ignored until complete. The processed file is moved out of the inbox.
- **Downloads pickup.** `WATCH_FOLDERS` (e.g. `C:\Users\Administrator\Downloads`) is checked with the inbox; files matching `WATCH_PATTERNS` (default `FAO_ORDER_TO_TRADE_RATIO_*.csv`) and not older than `WATCH_MAX_AGE_DAYS` are copied into the inbox once, leaving the original in place. The NSE member portal blocks automated browsers, so the NSE file is downloaded by hand in the browser (EXTRANET_dnld > FO > Investigation > Dnld) and picked up from Downloads.
- The newest valid report of each exchange is kept as `storage/latest/otr_latest_<exchange>.<ext>` and downloaded with `/api/reports/latest/download?exchange=NSE`.

## Peak margin

The **Peak Margin** section in the sidebar monitors client margin shortfall from the MCX peak margin snapshots.

- **Files.** MCX publishes about eight snapshots a day in the dated folders on the same server: `/<DD-MM-YYYY>/MCX_PeakMargin<TM>_<YYYYMMDD>_<NN>.csv`. The worker fetches every new snapshot of today and yesterday (`PEAK_MARGIN_LOOKBACK_DAYS`) in order, because the penalty is on the day's highest shortfall. It also fetches the MCX penalty file `Penalty_MCXCCL_*.csv` from the same folders. Files can be uploaded on the Overview page too; uploads update the figures but send no alerts.
- **Columns** (no header): date, time, CM ID, TM ID, client (`*OWN*` = own account), IM, ELM, additional margin, total margin, allocated collateral, other credit, shortfall. Shortfall = total margin − collateral − other credit, never below zero. *The meaning of the two collateral columns is inferred from the data; confirm it against the MCX file specification.*
- **Alerts** go to RMS and to the client (email and Telegram, set on **Clients & Contacts**). They are raised only for today's newest snapshot, so catching up after a restart does not send old alerts:
  - `Shortfall`: the client's shortfall is at least `PEAK_ALERT_MIN_SHORTFALL` (default ₹10,000) and at least `PEAK_ALERT_MIN_PERCENT` of the margin (default 0 = any).
  - `Shortfall increased`: an alerted shortfall grows by `PEAK_ALERT_RISE_PERCENT` (default 25%) or more.
  - `Cleared`: an alerted shortfall falls below the alert level.
- **Penalty.** The *Estimate* tab applies the SEBI short-collection rates to each client's highest shortfall of the day: 0.5% if below ₹1 lakh and below 10% of the margin, otherwise 1%; 5% when the client was short on more than 3 consecutive trading days or more than 5 days in the month (counting only days this utility has files for); plus 18% GST. It is an estimate. The *MCX penalty files* tab shows what MCX actually charged. The penalty file is dated a few days after the trade day it covers.
- Telegram linking works as for traders: generate a one-time code for the client on **Clients & Contacts**, and the client sends `/link <code>` to the bot.

## Notifications

Each alert has four deliveries: email to the trader, email to RMS, Telegram to the trader, and Telegram to RMS. Each one is switched on or off independently in `.env`.

- **pending**: waiting to be sent. Failures retry with exponential backoff (30 s up to 30 min) until `NOTIFY_MAX_ATTEMPTS` is reached.
- **sent**: delivered.
- **failed**: permanent error (for example, the trader blocked the bot or the address was refused) or retries exhausted. You can retry it from the **Alerts** page.
- **skipped**: the trader has no email on file, or their Telegram is not linked.
- **disabled**: the channel was turned off when the alert was created. These alerts are not sent later.

**Trader email** addresses are managed on the **Traders & Contacts** page. **RMS email** goes to `EMAIL_RMS_RECIPIENTS` (comma-separated).

**Telegram linking:**
1. The trader opens the bot and sends `/start`.
2. RMS verifies the trader, then clicks **Generate code** on the Traders & Contacts page. You can also run `python scripts\create_telegram_link_code.py --tm-id X --user-id Y`.
3. The code is single-use, stored only as a hash, and expires after `TELEGRAM_LINK_CODE_HOURS`. Share it privately with the trader.
4. The trader sends `/link CODE`. A Telegram account can link to only one trader, and a trader to only one Telegram account.

**RMS Telegram group:** add the bot to the group, send `/chatid` there, and put the ID in `TELEGRAM_RMS_CHAT_ID`.

Use **System → Send test** (or `python scripts\send_test_notification.py --channel email|telegram`) to check the RMS destinations.

## Security

- **Login:** the login page creates a signed, HttpOnly, `SameSite=Strict` session cookie, valid for `SESSION_HOURS`.
- **Password:** store it as a PBKDF2 hash. Run `python scripts\hash_password.py` and put the output in `DASHBOARD_PASSWORD_HASH`. A plain `DASHBOARD_PASSWORD` still works, but the dashboard shows a warning if it is weak.
- **Change password:** signed-in users click the key icon next to their name (bottom left). It needs the current password; the new one must be at least 10 characters with letters and a number or symbol. It is stored as a PBKDF2 hash in `storage/state/auth.json` and takes priority over the `.env` password. Every other signed-in browser is signed out.
- **Forgot the password:** on the server run `..\.venv\Scripts\python -m app.reset_password` from the `backend` folder. The `.env` password applies again and all sessions are signed out.
- **Brute force:** after `LOGIN_MAX_ATTEMPTS` failed logins from one IP, that IP is blocked for `LOGIN_WINDOW_MINUTES`.
- **Cross-site requests:** state-changing requests from an unknown `Origin` are rejected.
- **API docs:** `/docs` and `/openapi.json` require login. Sign in on the dashboard first.
- **Secrets:** they are only read from `.env` and are redacted from logs.
- **TLS certificates:** Telegram, SMTP and FTPS connections are verified against the Windows store, the Mozilla list from `certifi`, and any `.pem` file in `config\ca-certificates\`. MCX's FTPS server does not send its intermediate certificate, so `globalsign-gcc-r46-ov-tls-ca-2025.pem` (valid until 2029) is kept there. If MCX changes its certificate and FTPS fails with "unable to get local issuer certificate", add the new intermediate to that folder.
- **SFTP host key:** unknown SSH host keys are rejected. Verify the MCX fingerprint with MCX/IT, add it to the file in `SFTP_KNOWN_HOSTS_PATH`, and never disable this check.
- **Session key:** if `AUTH_SECRET_KEY` is empty, a random key is created in `storage/state/secret.key`.

## Local development

Ports: API **8185**, Vite **5185**. Ports 5173 and 5174 are not used.

```powershell
.\scripts\install.ps1 -SkipServices
.\scripts\start-dev.ps1
```

`start-dev.ps1` opens the API and worker in separate windows and runs Vite at http://127.0.0.1:5185. Vite forwards `/api` and `/docs` to port 8185.

To run each part by hand:

```powershell
cd backend
..\.venv\Scripts\python.exe -m app.run_api
..\.venv\Scripts\python.exe -m app.workers.main
```

## Windows deployment

1. Place WinSW at `services\winsw.exe`. The installed copy is WinSW v2.12.0 `WinSW-x64.exe` from github.com/winsw/winsw (SHA-256 `05b82d46ad331cc16bdc00de5c6332c1ef818df8ceefcd49c726553209b3a0da`).
2. Run `.\scripts\install.ps1` as Administrator. It installs dependencies, builds the frontend and installs the `MCX-OTR-API` and `MCX-OTR-Worker` services.
3. Configure `.env`:
   - SFTP settings and the known_hosts file
   - `DASHBOARD_PASSWORD_HASH`
   - notification settings
   - `APP_HOST=0.0.0.0` only if LAN access is needed
4. Edit the subnet in `scripts\open-firewall.ps1` and run it as Administrator.
5. Run `.\scripts\start.ps1`, then open `http://<server-ip>:8185`.
6. Schedule `scripts\backup.ps1` with Task Scheduler. The backup includes `.env`, so store it securely.

The services run as LocalSystem, start with Windows and restart after a crash. Stop them (`scripts\stop.ps1`) before using `start-dev.ps1`. Only one worker can run at a time; a second instance exits immediately. Logs are in `logs\api.log` and `logs\worker.log`, rotated daily.

## Open items to confirm

- MCX SFTP host, credentials, remote directory, exact file pattern and host-key fingerprint.
- NEAT ID mapping data for traders.
- Whether unattended password or key authentication is permitted by MCX.
- Company approval for sending trader information over email and Telegram.
- Peak margin file columns 10 and 11 (read as allocated collateral and other credit) and the penalty slabs MCX applies.
