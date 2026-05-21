import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ThemeToggle } from "@/components/shared/ThemeToggle"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/auth/login")

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col transition-colors duration-300">
      <header className="border-b border-border bg-card px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">Attend8</h1>
        <div className="flex gap-4 items-center">
          <ThemeToggle />
          <span className="text-sm text-muted-foreground">{session.user.name} ({session.user.role})</span>
          <form action="/api/auth/signout" method="POST">
            <button className="text-sm text-red-400 hover:text-red-300">Sign out</button>
          </form>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="w-64 border-r border-border bg-card p-4">
          <nav className="space-y-2 flex flex-col">
            <Link href="/dashboard" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Dashboard</Link>
            <Link href="/attendance" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Attendance</Link>
            <Link href="/leave" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Leave</Link>
            <Link href="/schedule" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Schedule</Link>
            {["admin", "manager"].includes(session.user.role as string) && (
              <a href="/reports" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Reports</a>
            )}
            {session.user.role === "admin" && (
              <>
                <div className="pt-4 pb-2 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Admin</div>
                <Link href="/admin" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Overview</Link>
                <Link href="/admin/users" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Users</Link>
                <Link href="/admin/attendance" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Attendance</Link>
                <Link href="/admin/devices" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Devices</Link>
                <Link href="/admin/shifts/templates" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Shift Templates</Link>
                <Link href="/admin/leave" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Leave Approvals</Link>
                <Link href="/admin/settings" className="px-4 py-2 hover:bg-accent hover:text-accent-foreground rounded">Settings</Link>
              </>
            )}
          </nav>
        </aside>
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
