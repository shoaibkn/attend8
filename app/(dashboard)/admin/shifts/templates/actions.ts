"use server"

import prisma from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireRole } from "@/lib/auth-helpers"
import { z } from "zod"

const templateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format (HH:mm)"),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format (HH:mm)"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid color format"),
  isActive: z.boolean().default(true),
})

export async function createShiftTemplate(data: z.infer<typeof templateSchema>) {
  await requireRole("admin")
  const parsed = templateSchema.safeParse(data)
  
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  try {
    const template = await prisma.shiftTemplate.create({
      data: parsed.data
    })
    revalidatePath("/admin/shifts/templates")
    return { success: true, template }
  } catch (error) {
    return { error: "Failed to create shift template" }
  }
}

export async function updateShiftTemplate(id: string, data: z.infer<typeof templateSchema>) {
  await requireRole("admin")
  const parsed = templateSchema.safeParse(data)
  
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  try {
    await prisma.shiftTemplate.update({
      where: { id },
      data: parsed.data
    })
    revalidatePath("/admin/shifts/templates")
    return { success: true }
  } catch (error) {
    return { error: "Failed to update shift template" }
  }
}

export async function deleteShiftTemplate(id: string) {
  await requireRole("admin")
  try {
    // Check if being used
    const inUse = await prisma.shift.count({ where: { shiftTemplateId: id } })
    if (inUse > 0) {
      return { error: "Cannot delete template that is in use by assigned shifts" }
    }

    await prisma.shiftTemplate.delete({ where: { id } })
    revalidatePath("/admin/shifts/templates")
    return { success: true }
  } catch (error) {
    return { error: "Failed to delete shift template" }
  }
}
