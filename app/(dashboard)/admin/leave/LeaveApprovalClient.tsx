"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { updateLeaveStatus } from "../../leave/actions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Check, X } from "lucide-react"

export default function LeaveApprovalClient({ initialRequests }: { initialRequests: any[] }) {
  const router = useRouter()
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const handleStatusUpdate = async (id: string, status: string) => {
    setLoadingId(id)
    try {
      await updateLeaveStatus(id, status)
      router.refresh()
    } catch (error: any) {
      alert(error.message)
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-card/50">
      <Table>
        <TableHeader>
          <TableRow className="border-neutral-800">
            <TableHead>Employee</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Dates</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {initialRequests.map((req) => {
            const days = Math.ceil((new Date(req.endDate).getTime() - new Date(req.startDate).getTime()) / (1000 * 3600 * 24)) + 1
            return (
              <TableRow key={req.id} className="border-border hover:bg-accent/50">
                <TableCell>
                  <p className="font-medium">{req.user.name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{req.user.employeeId}</p>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">{req.type.toLowerCase()}</Badge>
                </TableCell>
                <TableCell>
                  <p className="text-sm">{new Date(req.startDate).toLocaleDateString()} - {new Date(req.endDate).toLocaleDateString()}</p>
                  <p className="text-[10px] text-muted-foreground">{days} days</p>
                </TableCell>
                <TableCell className="max-w-xs truncate text-muted-foreground text-sm">
                  {req.reason || "-"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10"
                      disabled={!!loadingId}
                      onClick={() => handleStatusUpdate(req.id, "APPROVED")}
                    >
                      <Check className="w-4 h-4 mr-1" /> Approve
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="border-red-500/50 text-red-500 hover:bg-red-500/10"
                      disabled={!!loadingId}
                      onClick={() => handleStatusUpdate(req.id, "REJECTED")}
                    >
                      <X className="w-4 h-4 mr-1" /> Reject
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
          {initialRequests.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-neutral-500">
                No pending requests.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
