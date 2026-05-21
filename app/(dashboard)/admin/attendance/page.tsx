import { requireRole } from "@/lib/auth-helpers"
import { getKnownPaycodes } from "./actions"
import AdminAttendanceClient from "./AdminAttendanceClient"

export default async function AdminAttendancePage() {
  await requireRole("admin")

  const paycodes = await getKnownPaycodes()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Attendance Management</h2>
        <p className="text-muted-foreground">View attendance reports using employee paycodes from biometric devices.</p>
      </div>
      
      <AdminAttendanceClient initialPaycodes={paycodes} />
    </div>
  )
}
