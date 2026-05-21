"use client"

import { useState } from "react"
import { authClient } from "@/lib/auth-client"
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
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function UserListClient({ initialUsers }: { initialUsers: any[] }) {
  const [users, setUsers] = useState(initialUsers)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [tempPassword, setTempPassword] = useState("")

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name?.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
    const matchesRole = roleFilter === "all" || u.role === roleFilter
    return matchesSearch && matchesRole
  })

  // Basic Create User Form state
  const [formData, setFormData] = useState({ name: "", email: "", role: "employee", departmentId: "", employeeId: "" })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    // Generate a secure temp password
    const generatedPassword = Math.random().toString(36).slice(-8) + "A1!"
    
    const res = await authClient.admin.createUser({
      name: formData.name,
      email: formData.email,
      password: generatedPassword,
      role: formData.role as any,
      data: {
        mustChangePassword: true,
        departmentId: formData.departmentId,
        employeeId: formData.employeeId,
      }
    })

    if (res.data) {
      setTempPassword(generatedPassword)
      setUsers([...users, res.data])
      setFormData({ name: "", email: "", role: "employee", departmentId: "", employeeId: "" })
    }
  }

  const handleBan = async (userId: string, isBanned: boolean) => {
    if (isBanned) {
      await authClient.admin.unbanUser({ userId })
    } else {
      await authClient.admin.banUser({ userId })
    }
    // Optimistic update
    setUsers(users.map(u => u.id === userId ? { ...u, banned: !isBanned } : u))
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-4 flex-1 max-w-md">
          <Input 
            placeholder="Search users..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-background border-input"
          />
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[180px] bg-background border-input">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="employee">Employee</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>Add User</Button>
          </DialogTrigger>
          <DialogContent className="bg-card text-card-foreground border-border">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
              <DialogDescription>
                Add a new user to the system. They will be forced to change their password on first login.
              </DialogDescription>
            </DialogHeader>
            
            {tempPassword ? (
              <Alert className="bg-green-900/50 border-green-900 text-green-100">
                <AlertDescription>
                  User created successfully! Their temporary password is: <strong className="font-mono text-lg ml-2">{tempPassword}</strong>
                  <br/>Please copy this, it won't be shown again.
                </AlertDescription>
                <Button className="mt-4 w-full" variant="secondary" onClick={() => { setIsCreateOpen(false); setTempPassword(""); }}>
                  Done
                </Button>
              </Alert>
            ) : (
              <form onSubmit={handleCreate} className="space-y-4 pt-4">
                <Input placeholder="Full Name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background border-input"/>
                <Input placeholder="Email" type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="bg-background border-input"/>
                <Select value={formData.role} onValueChange={val => setFormData({...formData, role: val})}>
                  <SelectTrigger className="bg-background border-input">
                    <SelectValue placeholder="Select Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="employee">Employee</SelectItem>
                  </SelectContent>
                </Select>
                <Input placeholder="Employee ID / Paycode" required value={formData.employeeId} onChange={e => setFormData({...formData, employeeId: e.target.value})} className="bg-background border-input"/>
                <Button type="submit" className="w-full">Create User</Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <div className="border border-border rounded-lg overflow-hidden bg-card/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-accent/50">
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Employee ID</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((user) => (
              <TableRow key={user.id} className="border-border hover:bg-accent/50">
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell className="text-muted-foreground">{user.email}</TableCell>
                <TableCell>
                  {user.employeeId ? (
                    <Badge variant="outline" className="font-mono text-xs">{user.employeeId}</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize text-muted-foreground border-border">
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  {user.banned ? (
                    <Badge variant="destructive">Banned</Badge>
                  ) : (
                    <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">Active</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleBan(user.id, !!user.banned)}
                    className={user.banned ? "text-emerald-500" : "text-red-500"}
                  >
                    {user.banned ? "Unban" : "Ban"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filteredUsers.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No users found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
