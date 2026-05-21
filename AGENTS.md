<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Attendance & Time Management System — Project Rules

## Project overview

A full-stack attendance and time management system built with:

- **Framework**: Next.js 14+ (App Router, Server Components, Server Actions)
- **ORM**: Prisma with **Microsoft SQL Server**
- **Auth**: Better Auth (JWT-only, credentials + admin plugin)
- **UI**: Tailwind CSS + shadcn/ui (all interactive components must use shadcn/ui)
- **Validation**: Zod (shared between server and client)
- **Charts**: Recharts

The system manages employee clock-in/out, leave requests, shift scheduling, biometric machine integration, and attendance reporting across three roles: `admin`, `manager`, and `employee`.

---

## Critical SQL Server constraints (read before writing any schema or queries)

Prisma's SQL Server provider has two hard limitations that affect this entire codebase:

### 1. No `enum` type
SQL Server does not support Prisma's `enum` block. **All enum-like fields must be declared as `String` in the Prisma schema.** Type safety is enforced at the application layer using TypeScript `const` objects and Zod `z.enum()`.

Pattern to follow for every enum-like field:

```ts
// lib/enums.ts — single source of truth for all string-enum constants
export const Role = { ADMIN: "admin", MANAGER: "manager", EMPLOYEE: "employee" } as const
export type Role = typeof Role[keyof typeof Role]

export const LeaveType    = { ANNUAL: "ANNUAL", SICK: "SICK", CASUAL: "CASUAL", UNPAID: "UNPAID" } as const
export type LeaveType     = typeof LeaveType[keyof typeof LeaveType]

export const LeaveStatus  = { PENDING: "PENDING", APPROVED: "APPROVED", REJECTED: "REJECTED", CANCELLED: "CANCELLED" } as const
export type LeaveStatus   = typeof LeaveStatus[keyof typeof LeaveStatus]

export const DeviceType      = { FINGERPRINT: "FINGERPRINT", FACE: "FACE", CARD: "CARD", MULTIMODAL: "MULTIMODAL" } as const
export type DeviceType       = typeof DeviceType[keyof typeof DeviceType]

export const ConnectionMode  = { PUSH: "PUSH", PULL: "PULL" } as const
export type ConnectionMode   = typeof ConnectionMode[keyof typeof ConnectionMode]

export const DeviceStatus    = { ONLINE: "ONLINE", OFFLINE: "OFFLINE", ERROR: "ERROR", SYNCING: "SYNCING" } as const
export type DeviceStatus     = typeof DeviceStatus[keyof typeof DeviceStatus]

export const DeviceUsageType = { CHECKIN_ONLY: "CHECKIN_ONLY", CHECKOUT_ONLY: "CHECKOUT_ONLY", BOTH: "BOTH" } as const
export type DeviceUsageType  = typeof DeviceUsageType[keyof typeof DeviceUsageType]

export const PunchType  = { CHECKIN: "CHECKIN", CHECKOUT: "CHECKOUT", UNKNOWN: "UNKNOWN" } as const
export type PunchType   = typeof PunchType[keyof typeof PunchType]

export const InputType  = { FINGERPRINT: "FINGERPRINT", FACE: "FACE", CARD: "CARD", PIN: "PIN" } as const
export type InputType   = typeof InputType[keyof typeof InputType]

export const ShiftType  = { MORNING: "MORNING", AFTERNOON: "AFTERNOON", NIGHT: "NIGHT", FLEXIBLE: "FLEXIBLE" } as const
export type ShiftType   = typeof ShiftType[keyof typeof ShiftType]
```

In Prisma models, declare these fields as plain `String`:
```prisma
model BiometricDevice {
  deviceType     String  @default("FINGERPRINT")   // values from DeviceType
  connectionMode String  @default("PUSH")          // values from ConnectionMode
  status         String  @default("OFFLINE")       // values from DeviceStatus
  // ...
}
```

In Zod schemas, validate using `z.enum()`:
```ts
import { z } from "zod"
import { DeviceType } from "@/lib/enums"

const deviceSchema = z.object({
  deviceType: z.enum(Object.values(DeviceType) as [string, ...string[]]),
  // ...
})
```

### 2. No `Json` type
SQL Server does not support Prisma's `Json` scalar. **All JSON fields must be declared as `String` and manually serialised/deserialised in application code.**

```prisma
// In schema.prisma
rawPayload  String?   // stored as JSON.stringify(payload)
```

```ts
// Writing
await prisma.punchLog.create({
  data: { rawPayload: JSON.stringify(webhookBody) }
})

// Reading
const log = await prisma.punchLog.findUnique({ where: { id } })
const payload = log.rawPayload ? JSON.parse(log.rawPayload) : null
```

---

## Build phases (strict order)

Do not skip ahead. Each phase depends on the previous being complete and working.

---

### Phase 1 — Authentication & user management

**1a. Install dependencies**

```bash
npm install better-auth
npx auth secret    # Writes BETTER_AUTH_SECRET to .env automatically
```

**1b. Configure `lib/prisma.ts` (singleton)**

```ts
import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export default prisma
```

**1c. Configure `lib/auth.ts` (server)**

```ts
import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { admin } from "better-auth/plugins"
import { jwt } from "better-auth/plugins"
import prisma from "@/lib/prisma"

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "sqlserver" }),

  // JWT-only — no DB read on every session check
  session: {
    strategy: "jwt",
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,              // 5-minute signed cookie cache
      strategy: "jwt",
    },
    expiresIn: 60 * 60 * 24 * 7,  // 7 days
    updateAge: 60 * 60 * 24,       // Roll token daily
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 72,
  },

  plugins: [
    admin(),  // createUser, setRole, banUser, listUsers, setUserPassword, revokeUserSessions
    jwt({     // GET /api/auth/token and JWKS endpoint for external service verification
      jwt: {
        expirationTime: "7d",
        issuer: process.env.BETTER_AUTH_URL,
      },
    }),
  ],

  user: {
    additionalFields: {
      mustChangePassword: { type: "boolean", defaultValue: true },
      employeeId:         { type: "string",  required: false },
      departmentId:       { type: "string",  required: false },
    },
  },
})
```

**1d. Configure `lib/auth-client.ts` (client)**

```ts
import { createAuthClient } from "better-auth/react"
import { adminClient } from "better-auth/client/plugins"
import { jwtClient } from "better-auth/client/plugins"

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  plugins: [adminClient(), jwtClient()],
})

export const { signIn, signOut, useSession } = authClient
```

**1e. Mount the Better Auth handler**

`app/api/auth/[...all]/route.ts`:
```ts
import { auth } from "@/lib/auth"
import { toNextJsHandler } from "better-auth/next-js"

export const { GET, POST } = toNextJsHandler(auth)
```

**1f. Generate and migrate the schema**

Better Auth's CLI appends `user`, `session`, `account`, `verification`, and `jwks` tables to `schema.prisma`. Run:
```bash
npx @better-auth/cli generate --adapter prisma
npx prisma migrate dev --name init-better-auth
```

**Do not** manually write `user`, `session`, `account`, or `verification` models — the CLI owns them. Your domain fields are declared in `user.additionalFields` in `auth.ts`, not as raw Prisma model fields, so Better Auth's TypeScript inference stays in sync.

The `datasource` block in `schema.prisma` must be:
```prisma
datasource db {
  provider = "sqlserver"
  url      = env("DATABASE_URL")
}
```

**1g. Seed the first admin user**

`prisma/seed.ts` — use Better Auth's API (not raw `prisma.create`) so password hashing and hooks fire correctly:
```ts
import { auth } from "@/lib/auth"

async function main() {
  await auth.api.createUser({
    body: {
      name: "System Admin",
      email: "admin@company.com",
      password: "Admin@1234",     // Temporary — user must change this on first login
      role: "admin",
      data: {
        mustChangePassword: true,
        employeeId: "EMP-001",
      },
    },
  })
  console.log("Seed done. Login: admin@company.com / Admin@1234")
}

main()
```

**1h. Force password change on first login**

- `mustChangePassword` is stored as a custom field in the `user` table (declared via `additionalFields`).
- `middleware.ts` reads the JWT session and redirects to `/auth/change-password` when the flag is `true`, unless the path already starts with `/auth/change-password` or `/api/auth`.
- The change-password Server Action calls `auth.api.changePassword(...)` then sets `mustChangePassword = false` via `prisma.user.update(...)`.
- On success, redirect to `/dashboard`.

`middleware.ts`:
```ts
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export async function middleware(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  const path = request.nextUrl.pathname

  const isPublic = path.startsWith("/auth") || path.startsWith("/api/auth")

  if (!session && !isPublic) {
    return NextResponse.redirect(new URL("/auth/login", request.url))
  }

  if (session?.user.mustChangePassword && !path.startsWith("/auth/change-password")) {
    return NextResponse.redirect(new URL("/auth/change-password", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
```

**1i. Role guard helper**

`lib/auth-helpers.ts`:
```ts
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

export async function requireRole(minRole: "admin" | "manager") {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error("Unauthenticated")
  const role = session.user.role as string
  if (minRole === "admin" && role !== "admin") throw new Error("Forbidden")
  if (minRole === "manager" && !["admin", "manager"].includes(role)) throw new Error("Forbidden")
  return session
}
```

Call `await requireRole("admin")` at the top of every admin-only Server Action. Never read role from the client request body.

**1j. User management UI (admin-only — `/admin/users`)**

All UI components must come from shadcn/ui:

- **User list** — `Table` with `Input` for search, `Select` for role filter, `Badge` for active/banned status. Data via `auth.api.listUsers()`.
- **Create user** — `Dialog` + `Form` with `FormField` components. Admin sets name, email, role, department, employeeId. System generates a temporary password, sets `mustChangePassword: true`, and displays it once in an `Alert`.
- **Edit user** — `Sheet` or `Dialog` to update name, role, department.
- **Ban / unban** — `authClient.admin.banUser()` / `authClient.admin.unbanUser()`. All sessions are revoked on ban.
- **Reset password** — `auth.api.setUserPassword()`. Sets `mustChangePassword: true`. Shows new temporary password once.
- **Delete user** — `AlertDialog` for confirmation. Prefer soft-delete (ban) over hard delete.

---

### Phase 2 — Biometric machine management

Complete Phase 1 fully before starting Phase 2.

**Goal**: Register and monitor biometric attendance devices (ZKTeco / ADMS-compatible). The app acts as the ADMS server — devices push punch data via HTTP webhook.

**2a. Domain models (`schema.prisma`)**

Remember: no `enum` blocks (use `String`), no `Json` fields (use `String` + manual serialisation).

```prisma
model Department {
  id      String            @id @default(cuid())
  name    String            @unique
  devices BiometricDevice[]
  // users added in later phases
}

model BiometricDevice {
  id             String   @id @default(cuid())
  name           String                         // Human label e.g. "Main Gate"
  serialNumber   String   @unique               // From device hardware
  ipAddress      String?                        // For server→device commands (PULL mode)
  port           Int      @default(4370)
  location       String?
  deviceType     String   @default("FINGERPRINT")   // DeviceType enum values
  connectionMode String   @default("PUSH")          // ConnectionMode enum values
  status         String   @default("OFFLINE")       // DeviceStatus enum values
  lastSeenAt     DateTime?
  lastSyncAt     DateTime?
  authToken      String?                        // Validated in webhook payloads
  usageType      String   @default("BOTH")      // DeviceUsageType enum values
  gracePeriod    Int      @default(10)          // minutes
  isActive       Boolean  @default(true)
  departmentId   String?
  department     Department? @relation(fields: [departmentId], references: [id])
  punchLogs      PunchLog[]
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@index([serialNumber])
  @@index([status])
}

model PunchLog {
  id           String          @id @default(cuid())
  device       BiometricDevice @relation(fields: [deviceId], references: [id])
  deviceId     String
  employeeId   String                             // ID enrolled on the device
  punchTime    DateTime                           // Stored in UTC
  punchType    String   @default("UNKNOWN")       // PunchType enum values
  inputType    String   @default("FINGERPRINT")   // InputType enum values
  temperature  Float?
  isProcessed  Boolean  @default(false)           // false = not yet converted to Attendance
  rawPayload   String?                            // JSON.stringify(webhookBody) — no Json type in SQL Server
  processingError String?                         // Error message if processing failed
  createdAt    DateTime @default(now())

  @@index([deviceId, punchTime])
  @@index([employeeId, punchTime])
  @@index([isProcessed])                          // Critical — processing job queries this constantly
}
```

After adding models: `npx prisma migrate dev --name add-biometric-models`

**2b. ADMS webhook receiver**

`app/api/biometric/push/route.ts` — public POST endpoint, no user session required:

```ts
export async function POST(request: Request) {
  const body = await request.json()
  const { SerialNumber, AuthToken, PunchLog: punch } = body.RealTime ?? {}

  // 1. Find device by serial number
  const device = await prisma.biometricDevice.findUnique({
    where: { serialNumber: SerialNumber },
  })

  // 2. Validate auth token — return 401 silently if invalid
  if (!device || device.authToken !== AuthToken) {
    return new Response(null, { status: 401 })
  }

  // 3. Parse and normalise punch time to UTC
  const punchTime = new Date(punch.LogTime)   // adjust timezone offset as needed

  // 4. Insert raw PunchLog — do NOT process Attendance inline
  await prisma.$transaction([
    prisma.punchLog.create({
      data: {
        deviceId:    device.id,
        employeeId:  punch.UserId,
        punchTime,
        punchType:   punch.Type === "CheckIn" ? "CHECKIN" : punch.Type === "CheckOut" ? "CHECKOUT" : "UNKNOWN",
        inputType:   punch.InputType?.toUpperCase() ?? "FINGERPRINT",
        temperature: punch.Temperature ? parseFloat(punch.Temperature) : null,
        rawPayload:  JSON.stringify(body),   // String, not Json
        isProcessed: false,
      },
    }),
    prisma.biometricDevice.update({
      where: { id: device.id },
      data:  { lastSeenAt: new Date(), status: "ONLINE" },
    }),
  ])

  return new Response(null, { status: 200 })
}
```

Rules:
- Always return HTTP 200 quickly — device will timeout and retry if the response is slow.
- All heavy work (Attendance creation, employee lookup) happens in the processing job, not here.
- Normalise `LogTime` from the device's local timezone to UTC before storing.

ZKTeco ADMS webhook payload shape:
```json
{
  "RealTime": {
    "SerialNumber": "AXHN12345678",
    "LabelName": "Main Gate",
    "AuthToken": "device-secret-here",
    "PunchLog": {
      "Type": "CheckIn",
      "UserId": "EMP001",
      "LogTime": "2025-06-01 09:05:00 GMT +0530",
      "InputType": "Fingerprint",
      "Temperature": "36.5"
    }
  }
}
```

**2c. Punch log processing job**

`app/api/biometric/process/route.ts` — called by a cron trigger every 1–5 minutes:

1. Query up to 500 `PunchLog` records where `isProcessed = false`, ordered by `punchTime ASC`.
2. For each log, find `User` where `user.employeeId = punchLog.employeeId`.
3. If no user found, set `isProcessed = true` and `processingError = "Employee not found"`.
4. Apply `DeviceUsageType` logic:
   - `CHECKIN_ONLY` → always write `clockIn`
   - `CHECKOUT_ONLY` → always write `clockOut`
   - `BOTH` → if no `Attendance` for that user+date, create with `clockIn`; if `Attendance` exists but no `clockOut`, set `clockOut`
5. Upsert the `Attendance` record and mark `isProcessed = true` in a single `prisma.$transaction()`.

**2d. Biometric machine management UI (admin-only — `/admin/devices`)**

All UI from shadcn/ui:
- **Device list** — `Table` with `Badge` for status (online/offline/error). Columns: name, location, serial, last seen, punch count today.
- **Add device** — `Dialog` + `Form`: name, serial number, IP address, location, auth token, usage type, device type.
- **Device detail** — `/admin/devices/[id]`:
  - Status card: last seen, last sync, today's punch count.
  - Edit form in a `Sheet`.
  - Recent punch logs: paginated `Table` with `isProcessed` and `processingError` `Badge`.
  - Manual process button: POST to `/api/biometric/process?deviceId=[id]`.
  - Connection test button (PULL mode): pings device IP/port.
- **Employee enrollment tab** — Lists employees and their `employeeId` so admin can cross-reference with device enrollment.

---

### Phase 3 — Attendance tracking

Biometric punches from Phase 2 automatically populate `Attendance` records via the processing job. Also provide manual clock-in/out from the web UI as a fallback for employees without enrolled biometrics.

### Phase 4 — Leave management

Leave requests, manager approval, balance per type (`ANNUAL`, `SICK`, `CASUAL`, `UNPAID`), public holiday calendar.

### Phase 5 — Shift scheduling

Shift templates, calendar assignment, overtime detection, swap request workflow.

### Phase 6 — Reporting & notifications

Dashboards (Recharts), absenteeism trends, payroll-ready CSV export, late arrival alerts via email.

---

## Project structure

```
/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── change-password/          # Forced redirect when mustChangePassword = true
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── attendance/
│   │   ├── leave/
│   │   ├── schedule/
│   │   ├── reports/
│   │   └── admin/
│   │       ├── users/                # Phase 1
│   │       ├── devices/              # Phase 2
│   │       └── settings/
│   ├── api/
│   │   ├── auth/[...all]/            # Better Auth handler
│   │   ├── biometric/
│   │   │   ├── push/                 # ADMS webhook (device → server)
│   │   │   └── process/              # Cron: PunchLog → Attendance
│   │   └── cron/
│   └── layout.tsx
├── components/
│   ├── ui/                           # shadcn/ui (never edit directly)
│   ├── auth/
│   ├── users/
│   ├── devices/
│   ├── attendance/
│   └── shared/
├── lib/
│   ├── prisma.ts                     # Prisma singleton
│   ├── auth.ts                       # Better Auth server config
│   ├── auth-client.ts                # Better Auth client config
│   ├── auth-helpers.ts               # requireRole helper
│   ├── enums.ts                      # All string-enum constants (replaces Prisma enums)
│   ├── validations/                  # Zod schemas by domain
│   └── utils.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
└── middleware.ts
```

---

## Database schema notes

Better Auth manages: `user`, `session`, `account`, `verification`, `jwks` tables.
Your domain models: `Department`, `BiometricDevice`, `PunchLog`, `Attendance`, `Break`, `LeaveRequest`, `LeaveBalance`, `Shift`, `ShiftTemplate`, `Holiday`.

**Critical indexes to always maintain:**
- `@@index([serialNumber])` on `BiometricDevice`
- `@@index([deviceId, punchTime])` on `PunchLog`
- `@@index([employeeId, punchTime])` on `PunchLog`
- `@@index([isProcessed])` on `PunchLog` — the processing job queries this constantly
- `@@index([userId, date])` on `Attendance`

---

## UI conventions (shadcn/ui)

- **Every** interactive element must use a shadcn/ui component. No raw `<input>`, `<button>`, `<select>`, `<dialog>`, or `<table>`.
- Install with `npx shadcn@latest add <component>` — do not copy source manually.
- Components in `components/ui/` are never edited. Wrap them in `components/<domain>/` for domain behaviour.
- Use `cn()` from `lib/utils.ts` for all conditional class merging.
- Forms: always `react-hook-form` + `zodResolver` + shadcn `Form`, `FormField`, `FormItem`, `FormLabel`, `FormMessage`.
- Modals: shadcn `Dialog` or `Sheet` — never `window.alert` / `window.confirm`.
- Loading states: shadcn `Skeleton` for placeholders; `Button` with `disabled` + spinner for async actions.
- Tables: shadcn `Table` with `TableHeader`, `TableBody`, `TableRow`, `TableCell`.
- Status indicators: shadcn `Badge` with semantic variants.

---

## Coding conventions

### General
- TypeScript everywhere — no `.js` files in `app/` or `lib/`
- `async/await` over `.then()` chains
- Named exports for components; default exports only for Next.js pages/layouts
- Files under ~300 lines; split otherwise

### Next.js App Router
- Fetch data in Server Components via `await prisma.*` — no `useEffect` + fetch for initial data loads
- All mutations via Server Actions (`'use server'`)
- `revalidatePath()` or `revalidateTag()` after every mutation
- API routes (`app/api/*/route.ts`) only for: Better Auth handler, biometric webhook, cron endpoints
- Biometric webhook must return 200 immediately — store raw payload and exit

### Prisma + SQL Server
- Import singleton from `lib/prisma.ts` — never `new PrismaClient()` inline
- Multi-step mutations in `prisma.$transaction()`
- Always `select` only needed fields
- Run count + data in parallel with `Promise.all()` for paginated queries
- **No `enum` blocks** in `schema.prisma` — use `String` fields with constants from `lib/enums.ts`
- **No `Json` fields** in `schema.prisma` — use `String` and `JSON.stringify` / `JSON.parse`
- SQL Server uses `NVARCHAR(MAX)` for long text; add `@db.NVarChar(Max)` annotation when a string field needs to hold arbitrary-length content (e.g. `rawPayload`)

### Better Auth patterns
- Server-side session: `auth.api.getSession({ headers: await headers() })`
- Client-side session hook: `const { data: session } = authClient.useSession()`
- Admin operations always go through Better Auth's admin plugin — not raw `prisma.user.*`
- JWT stored in HttpOnly cookie — never in `localStorage`
- External JWT token (for other services): `authClient.token()`

### Validation
- Zod schemas in `lib/validations/` by domain
- Same schema used for Server Action parsing and client-side `zodResolver`
- Enum fields validated with `z.enum(Object.values(MyEnum) as [string, ...string[]])`
- `schema.safeParse()` in Server Actions — return structured errors, do not throw

---

## Environment variables

```
# Database (SQL Server)
DATABASE_URL="sqlserver://HOST:1433;database=DB_NAME;user=SA;password=PASSWORD;encrypt=true;trustServerCertificate=true"

# Better Auth (JWT)
BETTER_AUTH_SECRET=          # Generated by: npx auth secret
BETTER_AUTH_URL=             # e.g. http://localhost:3000

# App
NEXT_PUBLIC_APP_URL=         # Same as BETTER_AUTH_URL, used by auth-client.ts

# Email (optional — password reset, notifications)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

SQL Server connection string format options:
- Local dev with SQL Server Express: `sqlserver://localhost:1433;database=attendance;integratedSecurity=true;trustServerCertificate=true`
- SQL Server with credentials: `sqlserver://HOST:1433;database=DB;user=USER;password=PASS;encrypt=true`
- Azure SQL: `sqlserver://SERVER.database.windows.net:1433;database=DB;user=USER@SERVER;password=PASS;encrypt=true`

---

## Running the project

```bash
# Install dependencies
npm install

# Generate Better Auth secret
npx auth secret

# Generate Better Auth schema additions and merge into schema.prisma
npx @better-auth/cli generate --adapter prisma

# Apply migrations to SQL Server
npx prisma migrate dev --name init

# Seed the default admin user
npx prisma db seed

# Start dev server
npm run dev

# Open Prisma Studio (visual DB browser)
npx prisma studio
```

---

## Common pitfalls to avoid

- **Do not** use `enum` blocks in `schema.prisma` — SQL Server does not support them; use `String` + `lib/enums.ts`
- **Do not** use `Json` fields in `schema.prisma` — SQL Server does not support them; use `String` + `JSON.stringify`/`JSON.parse`
- **Do not** use `getServerSideProps` or `getStaticProps` — App Router only
- **Do not** manually create `user`, `session`, `account` models — Better Auth CLI owns them
- **Do not** read role from client-supplied data — always derive from the session server-side
- **Do not** write raw `<input>` or `<button>` HTML — use shadcn/ui components
- **Do not** process biometric webhook payloads inline — store immediately, process asynchronously
- **Do not** expose raw Prisma errors to the client — map to user-friendly messages
- **Do not** skip Zod validation on Server Actions — server-side validation is the source of truth
- **Do not** store JWT tokens in `localStorage` — Better Auth uses HttpOnly cookies

---

## Testing approach

- Unit tests for business logic helpers (`lib/`) with **Vitest**
- Integration tests for Server Actions against a seeded test SQL Server instance
- E2E tests for critical flows (login → force password change, admin creates user, biometric webhook → attendance record) with **Playwright**
- Test files alongside the code they test: `lib/biometric/process.test.ts`, etc.