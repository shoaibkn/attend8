import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/auth-helpers"
import TemplateListClient from "./TemplateListClient"

export default async function ShiftTemplatesPage() {
  await requireRole("admin")
  
  const templates = await prisma.shiftTemplate.findMany({
    orderBy: { createdAt: 'desc' }
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Shift Templates</h2>
          <p className="text-muted-foreground">Manage reusable work shifts for your organization.</p>
        </div>
      </div>
      
      <TemplateListClient initialTemplates={templates} />
    </div>
  )
}
