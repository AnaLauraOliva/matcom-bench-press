import {
  BarChart3,
  BicepsFlexed,
  BookOpen,
  Layers,
  LayoutDashboard,
  Sparkles,
  User,
  Users,
  Wrench,
} from 'lucide-react'

/** Secciones navegables del panel del entrenador. */
export type TrainerSection =
  | 'profile'
  | 'overview'
  | 'programs'
  | 'exercises'
  | 'generate'
  | 'routines'
  | 'corrections'
  | 'clients'
  | 'reports'
  | 'review'

/** Elementos de la navegación lateral del entrenador. */
export const TRAINER_NAVIGATION = [
  { id: 'profile' as const, label: 'Mi perfil', icon: User },
  { id: 'overview' as const, label: 'Resumen', icon: LayoutDashboard },
  { id: 'clients' as const, label: 'Clientes', icon: Users },
  { id: 'programs' as const, label: 'Programas', icon: Layers },
  { id: 'routines' as const, label: 'Rutinas', icon: BookOpen },
  { id: 'corrections' as const, label: 'Correcciones', icon: Wrench },
  { id: 'generate' as const, label: 'Generar rutina', icon: Sparkles },
  { id: 'exercises' as const, label: 'Banco de ejercicios', icon: BicepsFlexed },
  { id: 'reports' as const, label: 'Reportes', icon: BarChart3 },
]
