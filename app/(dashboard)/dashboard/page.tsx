import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { CalendarDays, Clock, Coffee, PlaneTakeoff } from "lucide-react"
import prisma from "@/lib/prisma"

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return null

  const userId = session.user.id
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0]
  const logicalDate = new Date(`${dateStr}T00:00:00.000Z`)

  const [todayAttendance, leaveCount] = await Promise.all([
    prisma.attendance.findUnique({
      where: { userId_date: { userId, date: logicalDate } },
      include: { breaks: true }
    }),
    prisma.leaveRequest.count({
      where: { userId, status: "APPROVED", endDate: { gte: now } }
    })
  ])

  const stats = [
    {
      title: "Today's Status",
      value: todayAttendance?.clockIn ? "Clocked In" : "Not Started",
      sub: todayAttendance?.clockIn ? `Started at ${new Date(todayAttendance.clockIn).toLocaleTimeString()}` : "Ready to work?",
      icon: Clock,
      color: todayAttendance?.clockIn ? "text-emerald-500" : "text-muted-foreground",
    },
    {
      title: "Active Breaks",
      value: todayAttendance?.breaks?.filter(b => !b.endTime).length || 0,
      sub: "Currently on break",
      icon: Coffee,
      color: "text-orange-500",
    },
    {
      title: "Upcoming Leave",
      value: leaveCount,
      sub: "Approved requests",
      icon: PlaneTakeoff,
      color: "text-blue-500",
    }
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Welcome back, {session.user.name}</h2>
        <p className="text-muted-foreground">Here's an overview of your activity today.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title} className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
