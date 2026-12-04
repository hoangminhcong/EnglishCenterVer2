import { httpAuthAdapter } from '../adapters/httpAuthAdapter'
import type { AuthRepository } from '../repositories/authRepository'
export const authService: AuthRepository = httpAuthAdapter
