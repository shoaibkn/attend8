import { auth } from "@/lib/auth"

async function main() {
  await auth.api.createUser({
    body: {
      name: "System Admin",
      email: "admin@company.com",
      password: "Admin@1234",     // Temporary — user must change this on first login
      role: "admin",
      data: {
        mustChangePassword: true,
        employeeId: "EMP-001",
      },
    },
  })
  console.log("Seed done. Login: admin@company.com / Admin@1234")
}

main()
