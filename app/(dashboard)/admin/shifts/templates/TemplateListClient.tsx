"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Plus, Trash2, Edit2, Loader2, Calendar } from "lucide-react"
import { createShiftTemplate, updateShiftTemplate, deleteShiftTemplate } from "./actions"
import { Card, CardContent } from "@/components/ui/card"

export default function TemplateListClient({ initialTemplates }: { initialTemplates: any[] }) {
  const [templates, setTemplates] = useState(initialTemplates)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  
  const [formData, setFormData] = useState({
    name: "",
    startTime: "09:00",
    endTime: "18:00",
    color: "#3b82f6",
    isActive: true
  })

  const resetForm = () => {
    setFormData({ name: "", startTime: "09:00", endTime: "18:00", color: "#3b82f6", isActive: true })
    setEditingId(null)
    setError("")
  }

  const handleEdit = (template: any) => {
    setFormData({
      name: template.name,
      startTime: template.startTime,
      endTime: template.endTime,
      color: template.color,
      isActive: template.isActive
    })
    setEditingId(template.id)
    setIsOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    
    try {
      const res = editingId 
        ? await updateShiftTemplate(editingId, formData)
        : await createShiftTemplate(formData)
        
      if (res.error) {
        setError(res.error)
      } else {
        setIsOpen(false)
        resetForm()
        // In a real app we'd refresh from server or update state
        window.location.reload()
      }
    } catch (err) {
      setError("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this template?")) return
    setLoading(true)
    try {
      const res = await deleteShiftTemplate(id)
      if (res.error) alert(res.error)
      else window.location.reload()
    } catch (err) {
      alert("Failed to delete")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if(!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700">
              <Plus className="w-4 h-4 mr-2" />
              New Template
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Shift Template" : "Create Shift Template"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Template Name</Label>
                <Input 
                  placeholder="e.g. General Shift" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="bg-muted/50 border-border"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Input 
                    type="time" 
                    value={formData.startTime}
                    onChange={e => setFormData({...formData, startTime: e.target.value})}
                    className="bg-muted/50 border-border"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Time</Label>
                  <Input 
                    type="time" 
                    value={formData.endTime}
                    onChange={e => setFormData({...formData, endTime: e.target.value})}
                    className="bg-muted/50 border-border"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Calendar Color</Label>
                <div className="flex gap-2 items-center">
                  <Input 
                    type="color" 
                    value={formData.color}
                    onChange={e => setFormData({...formData, color: e.target.value})}
                    className="w-12 h-10 p-1 bg-muted/50 border-border"
                  />
                  <span className="text-sm font-mono text-muted-foreground">{formData.color}</span>
                </div>
              </div>
              
              {error && <p className="text-sm text-red-500">{error}</p>}
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={loading} className="bg-emerald-600 hover:bg-emerald-700">
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingId ? "Update Template" : "Create Template"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 border-border">
              <TableHead>Template Name</TableHead>
              <TableHead>Timing</TableHead>
              <TableHead>Color</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {templates.map((template) => (
              <TableRow key={template.id} className="border-border hover:bg-accent/30 transition-colors">
                <TableCell className="font-semibold">{template.name}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs border-border bg-muted/30">
                      {template.startTime}
                    </Badge>
                    <span className="text-muted-foreground">→</span>
                    <Badge variant="outline" className="font-mono text-xs border-border bg-muted/30">
                      {template.endTime}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: template.color }} />
                    <span className="text-xs font-mono text-muted-foreground uppercase">{template.color}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {template.isActive ? (
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Active</Badge>
                  ) : (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(template)} className="h-8 w-8 p-0">
                      <Edit2 className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(template.id)} className="h-8 w-8 p-0">
                      <Trash2 className="w-4 h-4 text-red-400 hover:text-red-500" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {templates.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-10" />
                  <p>No shift templates found. Create one to get started.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
