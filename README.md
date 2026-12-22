# NetBill

A phone-friendly web app for a small WiFi / broadband business in India: customers, plans, payments, WhatsApp reminders, complaints and CSV export.

- `client/`: React (Vite), Tailwind CSS, React Router
- `server/`: Node.js, Express, JWT login
- `supabase/schema.sql`: database tables, indexes and functions
- `render.yaml`: optional one-step setup on Render

## 1. Create the database

1. Create a free project at [supabase.com](https://supabase.com). Choose the Mumbai region.
2. Open **SQL Editor**, paste all of `supabase/schema.sql` and press **Run**. Run it once only.
   Then run `supabase/add-upi-payments.sql` the same way.
3. Open **Project Settings > API Keys** and copy the **secret** key (`sb_secret_...`, or the older `service_role` key). Copy the project URL too.

The secret key gives full access to your data. Put it only in `server/.env` or your server host's settings.

## 2. Run on your computer

You need [Node.js](https://nodejs.org) 22 or newer. Check with `node -v`.

**Server** (first terminal):

```
cd server
npm install
copy .env.example .env
npm run setup:secrets
```

On Mac or Linux use `cp` instead of `copy`. The last command asks for an admin password and prints two lines. Paste them into `server/.env`, replacing the empty ones, and fill in the other values. Then:

```
npm run dev
```

**Client** (second terminal):

```
cd client
npm install
copy .env.example .env
npm run dev
```

Set `VITE_BUSINESS_NAME` in `client/.env`, then open http://localhost:5173 and log in with `ADMIN_EMAIL` and the password you chose.

Run the tests with `npm test` inside `server` or `client`.

**Sample data (optional):** inside `server`, run `npm run demo:add` to fill the app with sample customers, and `npm run demo:remove` to delete only those. Remove it before real use. The sample phone numbers are made up, so do not message them.

## 3. Settings

| File | Name | Meaning |
|---|---|---|
| server | `PORT` | Local port, normally 4000. Render sets its own. |
| server | `SUPABASE_URL` | Supabase project URL |
| server | `SUPABASE_SERVICE_KEY` | Supabase secret key |
| server | `ADMIN_EMAIL` | Login email |
| server | `ADMIN_PASSWORD_HASH` | From `npm run setup:secrets` |
| server | `JWT_SECRET` | From `npm run setup:secrets` |
| server | `JWT_EXPIRES_IN` | How long a login lasts, such as `7d` |
| server | `UPI_ID` | Optional. UPI ID that receives payments. Turns payment links on. |
| server | `UPI_NAME` | Name shown in UPI apps for that ID |
| server | `UPI_MERCHANT` | `yes` only for a merchant (business) UPI ID. Shows a pay button. |
| server | `OWNER_WHATSAPP` | Number that receives "I have paid" messages |
| server | `CLIENT_ORIGIN` | Website address allowed to use the API |
| client | `VITE_API_URL` | Server address. Leave it out when both parts are on Vercel. |
| client | `VITE_BUSINESS_NAME` | Name shown in WhatsApp messages |

To change the password, run `npm run setup:secrets` again and replace both values. This also logs out every device.

## 4. Deploy

First push the project to a **private** GitHub repository. `.gitignore` keeps both `.env` files out. (Option B does not need GitHub.)

### Option A: everything on Render (recommended)

1. On [render.com](https://render.com) choose **New > Blueprint** and select the repository. Render reads `render.yaml`.
2. Fill in the values it asks for. For the two addresses, start with:
   - `CLIENT_ORIGIN`: `https://netbill.onrender.com`
   - `VITE_API_URL`: `https://netbill-api.onrender.com`
3. After both services are created, check their real addresses. Render adds extra letters if a name is taken. If they differ, correct the two values under **Environment**, then redeploy both services.

`VITE_` values are built into the website, so it must be redeployed after they change.

### Option B: everything on Vercel

`vercel.json` puts the website and the API (`api/index.js`) in one Vercel project, on one address. Vercel's free Hobby plan is for personal, non-commercial use, so check whether your use needs a paid plan.

1. In the main project folder run `npx vercel`. Log in and accept the suggested answers. Keep `./` as the directory.
2. In the Vercel dashboard open the project, then **Settings > Environment Variables**. Add `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET` and `VITE_BUSINESS_NAME`. Do **not** add `VITE_API_URL`, `CLIENT_ORIGIN` or `PORT`.
3. Run `npx vercel --prod`. Repeat this command after every code or settings change.

`regions` in `vercel.json` is `dub1` (Ireland), to stay near an Ireland database. For a Mumbai database use `bom1`.

Login and complaint limits are counted in memory. Vercel can run several copies of the server, so these limits are less strict there. Use a long admin password.

### Check after deploying

1. Open `https://<your-api>/api/health`. It should show `{"ok":true}`.
2. Open the website and log in.
3. Add a plan and a customer, record a payment, then undo it.

## 5. How billing works

- A payment moves the due date forward from the **old due date**, not from the payment date. The default is 1 month; choose more when a customer pays several months together.
- Any amount moves the date. Part payments and balances are not tracked.
- A customer billed on the 31st is due on the last day of shorter months, then on the 31st again.
- An overdue customer's pending amount is the monthly price × every month that has come due.
- **Undo** removes a customer's latest payment and restores the old due date.
- **Pending this month** counts active customers due on or before the end of the month, including overdue ones.
- Changing a plan's price does not change what existing customers pay.
- Deleting a customer hides them but keeps their payments.

## 6. Customer complaint page

Customers can send a complaint at `https://<your-website>/complaint` without logging in. Share it from **Complaints > Link**.

- The customer enters their registered mobile number and the problem. A matching complaint appears as **Open**.
- The page never says whether a number is registered. Complaints from unknown numbers are not saved.
- There is no OTP, so call the customer before sending a technician.
- Limits: 3 complaints per number per day, and 5 unresolved complaints per customer.

## 7. UPI payment links

Set `UPI_ID`, `UPI_NAME` and `OWNER_WHATSAPP`, then restart or redeploy. Every active customer gets a private link, found on their page and inside WhatsApp reminders.

1. The customer pays by UPI and enters the 12-digit UTR number from the receipt.
2. The payment appears on **Home** under "UPI payments to check". Nothing is recorded yet.
3. The owner checks the bank, then taps **Money received** or **Reject**. Only the first one records a payment and moves the due date.

UPI apps block payments started from a button or link to a **personal** UPI ID, and limit a QR opened from the gallery to ₹2,000. So with a personal ID the page asks customers to copy the UPI ID or scan the QR. A merchant ID has no such block: set `UPI_MERCHANT` to `yes`.

The app cannot see the bank account. Never confirm from a screenshot. Automatic confirmation needs a payment gateway.

## 8. Free plan limits

- Render's free server sleeps after 15 idle minutes. The next visit takes about a minute, and the app shows a message.
- Supabase pauses a free project after about a week without activity. Open its dashboard to resume it.
- Supabase's free plan has no automatic backups. Download both CSV files every week.

## 9. Common problems

| Problem | Fix |
|---|---|
| "NetBill cannot start" | The message lists the wrong values in `server/.env`. |
| "Cannot reach the server" | Check that the server is running, `VITE_API_URL` is right, and `CLIENT_ORIGIN` exactly matches the website address. |
| "Something went wrong on the server" | Read the server terminal or Render logs. Usually `schema.sql` was not run, or the Supabase key is wrong. |
| "Database update is pending" | Run `supabase/add-upi-payments.sql` in the Supabase SQL Editor. |
| "Too many wrong attempts" | Wait 15 minutes. |
