import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/prisma'
import { resolveRole } from '@/lib/auth'

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    })
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email! }
        })
        if (!existingUser) {
          await prisma.user.create({
            data: {
              name: user.name!,
              email: user.email!,
              passwordHash: 'google-oauth',
              role: 'buyer'
            }
          })
        }
      }
      return true
    },
    async session({ session }) {
      if (session.user?.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: session.user.email }
        })
        if (dbUser) {
          const effectiveRole = resolveRole(dbUser.email, dbUser.role)
          ;(session.user as any).id = dbUser.id
          ;(session.user as any).role = effectiveRole

          if (process.env.JWT_SECRET) {
            ;(session as any).accessToken = jwt.sign(
              { id: dbUser.id, email: dbUser.email, role: effectiveRole },
              process.env.JWT_SECRET,
              { expiresIn: '7d' }
            )
          }
        }
      }
      return session
    }
  },
  pages: {
    signIn: '/login'
  }
})

export { handler as GET, handler as POST }