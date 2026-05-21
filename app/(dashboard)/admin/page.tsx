import { requireRole } from "@/lib/auth-helpers"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Users, HardDrive, FileCheck, ShieldCheck } from "lucide-react"
import Link from "next/link"

export default async function AdminDashboardPage() {
  await requireRole("manager")

  const adminModules = [
    {
      title: "User Management",
      description: "Manage employees, roles, and departments.",
      href: "/admin/users",
      icon: Users,
      color: "text-blue-400",
    },
    {
      title: "Device Management",
      description: "Register and monitor biometric terminals.",
      href: "/admin/devices",
      icon: HardDrive,
      color: "text-emerald-400",
    },
    {
      title: "Leave Approvals",
      description: "Review and process pending leave requests.",
      href: "/admin/leave",
      icon: FileCheck,
      color: "text-orange-400",
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-8 h-8 text-emerald-500" />
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Admin Control Center</h2>
          <p className="text-muted-foreground">System-wide configuration and management.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {adminModules.map((module) => (
          <Link key={module.href} href={module.href}>
            <div className="h-full p-6 bg-card border border-border rounded-xl hover:border-accent transition-colors group">
              <div className={`p-3 rounded-lg bg-accent w-fit mb-4 group-hover:scale-110 transition-transform ${module.color}`}>
                <module.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-1 text-card-foreground">{module.title}</h3>
              <p className="text-sm text-muted-foreground">{module.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
