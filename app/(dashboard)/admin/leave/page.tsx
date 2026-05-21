import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/auth-helpers"
import LeaveApprovalClient from "./LeaveApprovalClient"

export default async function AdminLeavePage() {
  await requireRole("manager")

  const pendingRequests = await prisma.leaveRequest.findMany({
    where: { status: "PENDING" },
    include: { user: { select: { name: true, employeeId: true } } },
    orderBy: { createdAt: 'asc' }
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Leave Approvals</h2>
        <p className="text-neutral-400">Review and process pending leave requests.</p>
      </div>

      <LeaveApprovalClient initialRequests={JSON.parse(JSON.stringify(pendingRequests))} />
    </div>
  )
}
