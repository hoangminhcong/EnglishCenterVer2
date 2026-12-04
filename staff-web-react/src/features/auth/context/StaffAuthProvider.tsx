import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type {
  AuthenticatedStaffSessionDto,
  PermissionCode,
  StaffLoginRequestDto,
} from '@english-center/contracts'
import { registerStaffUnauthorizedHandler } from '@/services/api/httpClient'
import { staffQueryClient } from '@/services/api/queryClient'
import { projectSessionToStaffUser } from '@/types/rbac.types'
import { StaffAuthContext } from './staffAuthContextInstance'
import { authService } from '../services/authService'
export function StaffAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthenticatedStaffSessionDto | null>(null),
    [isInitializing, setInitializing] = useState(true)
  const identity = useRef(''),
    generation = useRef(0)
  const apply = useCallback((next: AuthenticatedStaffSessionDto | null) => {
    const key = JSON.stringify(
      next && [next.user.id, next.role, next.employee.branchId, next.scopes, next.permissions],
    )
    if (key !== identity.current) {
      identity.current = key
      staffQueryClient.clear()
    }
    setSession(next)
  }, [])
  useEffect(() => {
    let mounted = true
    async function refresh() {
      const version = ++generation.current
      try {
        const response = await authService.getCurrentUser()
        if (mounted && version === generation.current) apply(response)
      } catch {
        if (mounted && version === generation.current) apply(null)
      } finally {
        if (mounted) setInitializing(false)
      }
    }
    registerStaffUnauthorizedHandler(() => {
      ++generation.current
      apply(null)
    })
    void refresh()
    window.addEventListener('focus', refresh)
    return () => {
      mounted = false
      registerStaffUnauthorizedHandler(null)
      window.removeEventListener('focus', refresh)
    }
  }, [apply])
  async function login(input: StaffLoginRequestDto) {
    const next = await authService.login(input)
    ++generation.current
    apply(next)
  }
  async function logout() {
    await authService.logout()
    ++generation.current
    apply(null)
  }
  const can = (code: PermissionCode) => session?.permissions.includes(code) ?? false
  return (
    <StaffAuthContext.Provider
      value={{
        session,
        user: session ? projectSessionToStaffUser(session) : null,
        isInitializing,
        login,
        logout,
        can,
        canAll: (codes) => codes.every(can),
        canAny: (codes) => codes.some(can),
      }}
    >
      {children}
    </StaffAuthContext.Provider>
  )
}
