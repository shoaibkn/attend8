import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { admin } from "better-auth/plugins"
import { jwt } from "better-auth/plugins"
import prisma from "@/lib/prisma"

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "sqlserver" }),

  // JWT-only — no DB read on every session check
  session: {
    strategy: "jwt",
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,              // 5-minute signed cookie cache
      strategy: "jwt",
    },
    expiresIn: 60 * 60 * 24 * 7,  // 7 days
    updateAge: 60 * 60 * 24,       // Roll token daily
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 72,
  },

  plugins: [
    admin(),  // createUser, setRole, banUser, listUsers, setUserPassword, revokeUserSessions
    jwt({     // GET /api/auth/token and JWKS endpoint for external service verification
      jwt: {
        expirationTime: "7d",
        issuer: process.env.BETTER_AUTH_URL,
      },
    }),
  ],

  user: {
    additionalFields: {
      mustChangePassword: { type: "boolean", defaultValue: true },
      employeeId:         { type: "string",  required: false },
      departmentId:       { type: "string",  required: false },
    },
  },
})
