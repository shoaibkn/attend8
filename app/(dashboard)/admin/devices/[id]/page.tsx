import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/auth-helpers"
import { notFound } from "next/navigation"
import DeviceDetailClient from "./DeviceDetailClient"

export default async function DeviceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin")
  const { id } = await params
  
  const device = await prisma.biometricDevice.findUnique({
    where: { id },
  })
  
  if (!device) notFound()

  return <DeviceDetailClient device={device} />
}
