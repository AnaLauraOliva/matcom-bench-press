import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  User,
} from 'lucide-react'

/** Secciones navegables dentro del panel del cliente. */
export type ClientSection = 'overview' | 'routines' | 'sessions' | 'profile'

/** Elementos de la navegación lateral del cliente. */
export const CLIENT_NAVIGATION = [
  { id: 'overview' as const, label: 'Resumen', icon: LayoutDashboard },
  { id: 'routines' as const, label: 'Mis rutinas', icon: Dumbbell },
  { id: 'sessions' as const, label: 'Sesiones y reportes', icon: Activity },
  { id: 'profile' as const, label: 'Mi perfil', icon: User },
]