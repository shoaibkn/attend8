"use server"

import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/auth-helpers"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { DeviceType, ConnectionMode, DeviceUsageType } from "@/lib/enums"

const deviceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  ipAddress: z.string().min(1, "IP Address is required"),
  port: z.number().default(4370),
  location: z.string().min(1, "Location is required"),
  serialNumber: z.string().optional(),
  authToken: z.string().optional(),
  usageType: z.enum(Object.values(DeviceUsageType) as [string, ...string[]]),
  deviceType: z.enum(Object.values(DeviceType) as [string, ...string[]]),
})

export async function createDevice(data: z.infer<typeof deviceSchema>) {
  await requireRole("admin")

  const parsed = deviceSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  try {
    if (parsed.data.serialNumber) {
      const existing = await prisma.biometricDevice.findFirst({
        where: { serialNumber: parsed.data.serialNumber }
      })
      
      if (existing) {
        return { error: "Device with this serial number already exists" }
      }
    }

    const device = await prisma.biometricDevice.create({
      data: {
        ...parsed.data,
        serialNumber: parsed.data.serialNumber || null
      }
    })

    revalidatePath("/admin/devices")
    return { success: true, device }
  } catch (error: any) {
    return { error: error.message || "Failed to create device" }
  }
}
