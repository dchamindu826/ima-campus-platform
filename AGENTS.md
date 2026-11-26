# SM48 — Rules for AI coding agents (Antigravity, Claude, Gemini, Cursor)

These rules are always on for this repository. Read the whole file before you change anything.
If a rule here conflicts with what you think is "better", follow the rule and tell the owner what you would change.

---

## 0. The 10 golden rules (never break these)

1. **Change only what was asked.** Do not touch files, functions, styles, names or logic that the request did not mention. No "while I was here" fixes, no reformatting, no renaming, no reordering imports, no removing comments (including Sinhala/Singlish comments).
2. **Never change existing business logic silently.** Payment status codes, access rules, wallet maths, installment logic, delivery rules, roles and permissions keep working exactly as they do today unless the request explicitly says to change them. If the request needs a logic change, say so in the plan first.
3. **Use the existing constants and codes — never invent new ones.** Approved is `status = 1` everywhere. Do not write `2` for approved in one place and `1` in another. Check section 3 before writing any status/type number.
4. **Search before you write.** Before adding a helper, endpoint, component or constant, search the repo (`grep -rn`) for an existing one and reuse it. Do not create a second version of something that exists.
5. **Never break the database.** Never run `prisma db push --accept-data-loss`, `prisma migrate reset`, `DROP`, `TRUNCATE` or a mass `UPDATE/DELETE` without a `WHERE`. See section 5.
6. **Never commit, push, merge or deploy unless the owner says so in this conversation.**
7. **Keep the app building.** After every change: frontend `npm run build` passes, backend files pass `node --check`. Do not leave half-finished code.
8. **Light mode AND dark mode.** Every UI change must look right in both. See section 6.
9. **If unsure, ask.** If the request is unclear, could mean two different things, or would delete/overwrite data — stop and ask one short question. Do not guess on money, access or data.
10. **Report honestly.** At the end, list exactly which files you changed and what you did NOT test. Never say "tested" if you only built it.

---

## 1. How the owner talks to you

- The owner writes in **Singlish** (Sinhala in English letters mixed with English). Understand it, and reply in simple English or the same Singlish mix. Keep replies short and clear.
- Common words:

| Singlish | Meaning |
|---|---|
| machan | friend (just a greeting, ignore) |
| hadanna / hadala denna | build / make / fix |
| wenas karanna | change |
| danna / add karanna | add / put |
| ain karanna / ayin karanna | remove |
| ona / oney | need / want |
| epa | don't |
| natnam / nathnam | otherwise / if not |
| kalin wagema | same as before (do not change behaviour) |
| lassanata | nicely / clean UI |
| sampurnayenma | completely |
| tynwa / thiyenawa | there is / it has |
| wada karanne na / awul | not working / broken |
| ethakota | then / so that |
| eka | it / that one |
| lamaya / lamai | student / students |
| sir / staff / coordinator | staff users |

- "**UI eka witharak**" = change only the UI, keep all logic and API calls the same.
- "**logic eka wenas karanna epa**" = absolutely no behaviour change.
- When the owner gives a patch file + prompt, follow section 9 exactly.

---

## 2. Project map

```
backend/            Express 5 + Prisma 6 (MySQL), PM2. All routes under /api
  controllers/      one controller per area (paymentController, studentController, ...)
  routes/           express routers, mounted in server.js
  middlewares/      authMiddleware.js → verifyToken, requireStaff, requireAdmin, requireAdminOrManager
  services/         cron jobs (node-cron) — required from server.js
  prisma/schema.prisma
  storage/          uploaded files, served at /api/storage/<folder>/<file>
frontend/           React 19 + Vite + Tailwind v4, react-hot-toast, lucide-react
  src/api/axios.js  THE axios instance — always import this, never raw axios / fetch with hard-coded URLs
  src/contexts/ThemeContext.jsx   light/dark
  src/styles/       bento.css (admin tokens + light remap), lms-light.css, sunrise.css (student LMS), erp.css
  src/pages/student/...           student LMS (StudentDashboardV2 + components/sunrise/*)
  src/components/payments-review/ admin Payment review screen (/admin/payments)
  src/components/common/PaymentManagement.jsx  OLD payment screen (/admin/payments-classic) — keep, don't edit
```

- Timezone for everything user-facing: **Asia/Colombo (UTC+05:30)**.
- Currency: LKR. Show as `LKR 3,500`.
- Slips/documents URL: `${axios.defaults.baseURL}/storage/documents/<file>`. Wall/announcement images: `/storage/posts/<file>`.

---

## 3. Codes and constants — the single source of truth

Use these exactly. If you find code that disagrees, do not "fix" it silently — report it.

### Payment.status (DB integer)
| Value | Meaning | Notes |
|---|---|---|
| `0` | Pending | if `method = 'Upcoming'` it is a future installment due, not a submission |
| `1` | Approved | also Free Card (amount 0 + remark has `Free Card`) and Discount (remark has `Custom Breakdown`) |
| `2` | Rejected | |
| `3` | Non Paid | |
| `4` | Post Pay | temporary access until `valid_until` (5 days, `POST_PAY_DAYS` in paymentController). Expired → back to `0` (cron `services/postPayExpiryCron.js` + check in getPayments) |
| `5` | Trash | |

- **Student has access when status is in `[1, 4]`.** This exact rule is used in studentController, studentCommunityController, afterSeminarInquiryController, dataExportController. Do not change it in one place only.
- The frontend receives **labels** from `getPayments`: `'Pending' | 'Upcoming' | 'Approved' | 'Free Card' | 'Discount' | 'Rejected' | 'Non Paid' | 'Post Pay' | 'Trash'`. Compare labels in the frontend, numbers in the backend. Never mix them.

### Payment.payment_type
`1` Monthly · `2` Installment · `3` Full. (Frontend label: `type` = `'Monthly' | 'Installment' | 'Full'`.)

### Class / course type
`Course.courseType` and `Group.classType`: `1` Theory · `2` Paper class.

### Remark markers (text tags inside Payment.remark — other code searches for them)
`[UPGRADE]` · `[CUSTOM_PRICES:{...}]` · `Custom Breakdown:` · `[Free Card Granted]` · `[Institute Payment]` · `[ADJUSTED]:` · `[POST PAY]:` · `[ADMIN]:` · `[SYSTEM]:` · `Wallet Excess (-LKR x) applied` / `Wallet Due (+LKR x) applied`.
Never rename, translate or reformat these. Always **append** to remark with `\n\n`, never overwrite it.

### Wallet
`User.walletBalance`: **positive = credit (overpaid)**, **negative = arrears (owes money)**. Expected amount = subjects total − walletBalance. Wallet changes only through the existing approve logic in `paymentController.paymentAction` / `approveInstallment`. Do not write new wallet maths.

### Delivery.status (string)
`'Pending'` · `'Packed'` · `'On the way'` · `'Received'` · `'Not Received'` · `'Hold'` · `'Returned'` · `'Delivered'` (self-picked/given). Exact spelling and case.

### Roles (compare upper-cased)
`SYSTEM_ADMIN`, `DIRECTOR`, `SUPER` (full) · Finance = `department === 'Finance'` or role `FINANCE` · `MANAGER`, `ASS MANAGER` / `ASS_MANAGER` · `COORDINATOR`, `STAFF`, ... (see `requireStaff`) · students = `STUDENT` / `USER`.
New staff-only routes must use `requireStaff` (or stricter). Never expose admin actions without a role check.

---

## 4. Backend rules

- Reuse existing handlers. Example: to approve a payment from a new feature, call the existing approve flow (see `controllers/paymentReviewController.js` → `approveViaExisting`) — do not copy the wallet/installment/delivery/CRM/GSheet code.
- Side effects that must still happen on approve: wallet settlement, next installment phase, `syncLeadEnrollment`, `createAutoDeliveryForPayment` (with de-duplication), `markPaymentOnGSheet`. If your change skips one, say why.
- Always validate input (`parseInt`, required fields) and return `{ error: '...' }` with a proper status code. Keep existing response shapes — the frontend depends on them.
- Use `safeJson` where the controller already does (BigInt safety).
- New cron jobs go in `backend/services/*.js` and are `require`d once in `server.js`.
- Do not add new npm packages unless asked. If you must, say which and why.
- Check: `node --check <file>` for every backend file you touch.

---

## 5. Database rules (Prisma + MySQL) — read twice

- The live database has tables that are **not** in `schema.prisma` (`AcademicContent`, `AcademicFolder`, `AcademicIntake`, `AcademicLecturer`, `AcademicSubject`, `AcademicYear` — used with raw SQL in adminController) and `Course.logo` is `VARCHAR(255)` in the DB. Because of this drift:
  - **NEVER run `npx prisma db push` against the live DB.** It tries to drop those tables.
  - **NEVER use `--accept-data-loss`.** Ever.
- To add a new table/column: add it to `schema.prisma`, then write a small **SQL file** (`CREATE TABLE IF NOT EXISTS ...` / `ALTER TABLE ... ADD COLUMN ...`) that matches Prisma's types, and ask the owner to run it after a `mysqldump` backup. Then `npx prisma generate` (this does not touch the DB).
- Prefer **additive** changes (new nullable columns, new tables). Never rename or drop a column/table without explicit approval.
- Do not change the meaning of an existing column (e.g. what `status = 1` means).
- Any script that updates many rows: show the `WHERE`, run a `SELECT COUNT(*)` with the same `WHERE` first, and ask before running.

---

## 6. Frontend / UI rules

- Import the API client: `import axios from '../../api/axios'` (relative path from the file). Paths are relative to `/api` (e.g. `axios.get('/admin/payments')`).
- Theme:
  - Dark mode = `html.dark`. Light mode = `html[data-theme="light"]`.
  - Admin pages use bento tokens: `var(--bg) --card --card2 --line --text --muted --orange --teal --navy --orangeSoft --tealSoft --orangeText --tealText --ok --okSoft --tile-shadow`.
  - Student LMS uses Sunrise tokens on `#lms-root`: `var(--sr-bg) --sr-card --sr-card-2 --sr-text --sr-muted --sr-line --sr-orange --sr-teal --sr-navy ...`.
  - Brand colours only: orange `#F26B25`, teal `#1DBDB3`, navy `#0B1226`/`#13213D`. No random new colours.
- `bento.css` remaps many Tailwind classes in light mode (`bg-white`, `text-white`, `text-slate-*`, `bg-gradient-to-*` ...). New screens should use the token variables above. A wrapper with class `dark-preserve` opts out of that remap **but also forces white text** — add your own colour override (see `.pr-root.dark-preserve` in `components/payments-review/payment-review.css`).
- `erp.css` keeps its `button,input,select,textarea{font:inherit;color:inherit}` reset inside `@layer base`. Do not move it back out — it would break every Tailwind text colour on buttons.
- Modals/drawers: render with `createPortal(..., document.body)` (parents with `backdrop-blur`/`transform` clip fixed elements). Add `dark-preserve` + token classes on the portal root.
- Never define a component inside another component's body if it contains inputs (they lose focus on every keystroke). Define it at module level.
- Toasts: `react-hot-toast` (`toast.success / toast.error`). Icons: `lucide-react`.
- Do not remove existing features from a screen when redesigning it (filters, export, AI verify, ghost login, etc.) unless asked.
- Mobile: check 390px width does not overflow.
- Check: `cd frontend && npm run build` must pass.

---

## 7. Before you start (every task)

1. Restate the request in 2–4 bullet points and list the files you plan to touch.
2. Search for existing code you can reuse.
3. If the change touches **money, access, status codes, wallet, deliveries, roles or the database**, write a short plan and wait for the owner's OK.
4. Then make the smallest change that does the job.

## 8. Definition of done (every task)

- [ ] Only the planned files changed (`git status` / `git diff --stat` shown to the owner).
- [ ] No unrelated formatting/renaming in the diff.
- [ ] Status/type codes match section 3.
- [ ] Frontend `npm run build` passes; touched backend files pass `node --check`.
- [ ] UI checked in light and dark mode (screenshots if possible).
- [ ] Final message: what changed, how to test it, what was NOT tested, any risk. In simple words.
- [ ] Nothing committed/pushed unless the owner asked.

---

## 9. Applying a patch file from the owner

1. `git fetch origin`, check out the branch the prompt names, create a new branch.
2. `git apply --check <file>.patch` — if it prints anything, **STOP** and show the error. Never hand-merge or "adapt" a patch.
3. `git apply <file>.patch`, then `git status`.
4. Do exactly the DB / build / restart steps in the prompt — nothing more (no `prisma db push`!).
5. Run the smoke tests in the prompt and report each one as pass/fail with screenshots.
6. Do not edit the patched code to "improve" it. If something fails, report it with the error and wait.

---

## 10. Known traps (learned the hard way)

- `prisma db push` → wants to drop Academic* tables. Don't.
- Light mode text turning white → a `dark-preserve` wrapper without a colour override.
- Button text colours ignored → the unlayered `erp.css` reset (now fixed with `@layer base`).
- Gradients missing in light mode → bento.css strips `bg-gradient-to-*`; use inline `style={{ background: 'linear-gradient(...)' }}`.
- Modal cut off / behind sidebar → not portaled, or z-index below the sidebar (use `z-[99990]`+).
- Post Pay is 5 days (not 7). Expiry returns the payment to Pending automatically.
- One student with several payments must show as **one** card in payment review (grouped by `studentId`), Pending oldest-first.
