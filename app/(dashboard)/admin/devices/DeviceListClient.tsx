"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createDevice } from "./actions"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export default function DeviceListClient({ initialDevices }: { initialDevices: any[] }) {
  const router = useRouter()
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  
  const [formData, setFormData] = useState({
    name: "",
    serialNumber: "",
    ipAddress: "",
    port: "4370",
    location: "",
    authToken: "",
    usageType: "BOTH",
    deviceType: "FINGERPRINT"
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    
    const res = await createDevice({
      ...formData,
      port: parseInt(formData.port)
    } as any)
    if (res.error) {
      setError(res.error)
      setLoading(false)
    } else {
      setIsCreateOpen(false)
      setLoading(false)
      router.refresh()
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>Add Device</Button>
          </DialogTrigger>
          <DialogContent className="bg-card text-card-foreground border-border">
            <DialogHeader>
              <DialogTitle>Register Biometric Device</DialogTitle>
              <DialogDescription>
                Add an ADMS compatible terminal to receive push logs.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              {error && <div className="text-red-500 text-sm">{error}</div>}
              
              <div className="grid grid-cols-2 gap-4">
                <Input placeholder="Device Name (Required)" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background border-input"/>
                <Input placeholder="IP Address (Required)" required value={formData.ipAddress} onChange={e => setFormData({...formData, ipAddress: e.target.value})} className="bg-background border-input"/>
                <Input placeholder="Port (Default: 4370)" required type="number" value={formData.port} onChange={e => setFormData({...formData, port: e.target.value})} className="bg-background border-input"/>
                <Input placeholder="Location (Required)" required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="bg-background border-input"/>
                <Input placeholder="Serial Number (Optional)" value={formData.serialNumber} onChange={e => setFormData({...formData, serialNumber: e.target.value})} className="bg-background border-input"/>
                <Input placeholder="Auth Token (Optional Webhook Secret)" value={formData.authToken} onChange={e => setFormData({...formData, authToken: e.target.value})} className="bg-background border-input"/>
                
                <Select value={formData.deviceType} onValueChange={val => setFormData({...formData, deviceType: val})}>
                  <SelectTrigger className="bg-background border-input">
                    <SelectValue placeholder="Device Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FINGERPRINT">Fingerprint</SelectItem>
                    <SelectItem value="FACE">Face Recognition</SelectItem>
                    <SelectItem value="CARD">RFID Card</SelectItem>
                    <SelectItem value="MULTIMODAL">Multi-modal</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={formData.usageType} onValueChange={val => setFormData({...formData, usageType: val})}>
                  <SelectTrigger className="bg-background border-input">
                    <SelectValue placeholder="Usage Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BOTH">Both (In/Out)</SelectItem>
                    <SelectItem value="CHECKIN_ONLY">Check-in Only</SelectItem>
                    <SelectItem value="CHECKOUT_ONLY">Check-out Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Registering..." : "Register Device"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border border-border rounded-lg overflow-hidden bg-card/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-accent/50">
              <TableHead>Name</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Serial No</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Seen</TableHead>
              <TableHead className="text-right">Today's Punches</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initialDevices.map((device) => (
              <TableRow key={device.id} className="border-neutral-800 hover:bg-neutral-800/50 cursor-pointer" onClick={() => router.push(`/admin/devices/${device.id}`)}>
                <TableCell className="font-medium text-emerald-400">{device.name}</TableCell>
                <TableCell className="text-muted-foreground">{device.location || "-"}</TableCell>
                <TableCell className="font-mono text-xs">{device.serialNumber}</TableCell>
                <TableCell>
                  {device.status === "ONLINE" ? (
                     <Badge className="bg-emerald-500/10 text-emerald-500">ONLINE</Badge>
                  ) : (
                     <Badge variant="outline" className="text-muted-foreground">OFFLINE</Badge>
                  )}
                </TableCell>
                <TableCell className="text-neutral-400 text-sm">
                  {device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : "Never"}
                </TableCell>
                <TableCell className="text-right font-mono text-foreground">
                  {device.todayPunchCount}
                </TableCell>
              </TableRow>
            ))}
            {initialDevices.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-neutral-500">
                  No devices registered.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
