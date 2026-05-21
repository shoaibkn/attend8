import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/auth-helpers"
import DeviceListClient from "./DeviceListClient"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Wifi } from "lucide-react"

export default async function AdminDevicesPage() {
  await requireRole("admin")
  
  const devices = await prisma.biometricDevice.findMany({
    orderBy: { createdAt: 'desc' },
    include: { department: true }
  })
  
  // Also get today's punch count for each device
  const today = new Date()
  today.setUTCHours(0,0,0,0)
  
  const counts = await prisma.punchLog.groupBy({
    by: ['deviceId'],
    where: { punchTime: { gte: today } },
    _count: { _all: true }
  })
  
  const deviceData = devices.map(d => ({
    ...d,
    todayPunchCount: counts.find(c => c.deviceId === d.id)?._count._all || 0
  }))

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Biometric Devices</h2>
          <p className="text-muted-foreground">Manage registered ADMS terminals and sync settings.</p>
        </div>
        <Link href="/admin/devices/test">
          <Button variant="outline" className="border-border hover:bg-accent">
            <Wifi className="w-4 h-4 mr-2 text-emerald-500" />
            Test PULL Connection
          </Button>
        </Link>
      </div>

      <DeviceListClient initialDevices={deviceData} />
    </div>
  )
}
