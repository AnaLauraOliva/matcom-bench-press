import {
  Activity,
  BicepsFlexed,
  Dumbbell,
  LayoutDashboard,
  User,
} from 'lucide-react'

/** Secciones navegables del panel del cliente. */
export type ClientSection =
  | 'overview'
  | 'routines'
  | 'exercises'
  | 'sessions'
  | 'profile'

/** Elementos del menú lateral del cliente. */
export const CLIENT_NAVIGATION = [
  { id: 'overview' as const, label: 'Resumen', icon: LayoutDashboard },
  { id: 'routines' as const, label: 'Mis rutinas', icon: Dumbbell },
  { id: 'exercises' as const, label: 'Banco de ejercicios', icon: BicepsFlexed },
  { id: 'sessions' as const, label: 'Sesiones y reportes', icon: Activity },
  { id: 'profile' as const, label: 'Mi perfil', icon: User },
]