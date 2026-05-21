import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import AttendanceClient from "./AttendanceClient"

export default async function AttendancePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return null

  const userId = session.user.id
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0]
  const logicalDate = new Date(`${dateStr}T00:00:00.000Z`)

  const todayAttendance = await prisma.attendance.findUnique({
    where: { userId_date: { userId, date: logicalDate } },
    include: { breaks: { orderBy: { startTime: 'asc' } } }
  })

  const recentAttendance = await prisma.attendance.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
    take: 30,
    include: { breaks: { orderBy: { startTime: 'asc' } } }
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Attendance</h2>
        <p className="text-muted-foreground">Track your daily work hours and breaks.</p>
      </div>

      <AttendanceClient 
        todayAttendance={JSON.parse(JSON.stringify(todayAttendance))} 
        recentAttendance={JSON.parse(JSON.stringify(recentAttendance))} 
      />
    </div>
  )
}
