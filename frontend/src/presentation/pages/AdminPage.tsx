import { useState } from 'react'
import { BarChart3, Copy, Dumbbell, Layers, MapPin, Menu, Users } from 'lucide-react'

import AdminProgramsSection from '../components/admin/AdminProgramsSection'
import AdminReportsSection from '../components/admin/AdminReportsSection'
import DuplicateExercisesSection from '../components/admin/DuplicateExercisesSection'
import DuplicateRoutinesSection from '../components/admin/DuplicateRoutinesSection'
import ManageLocationsSection from '../components/admin/ManageLocationsSection'
import UsersSection from '../components/admin/UsersSection'
import AppSidebar, {
  type AppSidebarGroup,
} from '../components/layout/AppSidebar'
import PageLayout from '../components/layout/PageLayout'
import { useAuthSession } from '../contexts/useAuthSession'

const SECTIONS = [
  { id: 'users', label: 'Usuarios', icon: Users },
  { id: 'locations', label: 'Sedes', icon: MapPin },
  { id: 'programs', label: 'Programas', icon: Layers },
  { id: 'duplicates', label: 'Rutinas duplicadas', icon: Copy },
  { id: 'exercise-duplicates', label: 'Ejercicios duplicados', icon: Dumbbell },
  { id: 'reports', label: 'Reportes', icon: BarChart3 },
] as const

type AdminSection = (typeof SECTIONS)[number]['id']

const PAGE_CONTENT: Record<AdminSection, { title: string; description: string }> = {
  users: {
    title: 'Gestión de usuarios',
    description: 'Consulta, desactiva o elimina las cuentas de usuario del gimnasio.',
  },
  locations: {
    title: 'Gestión de sedes',
    description: 'Administra las sedes físicas del gimnasio, sus direcciones y clientes vinculados.',
  },
  programs: {
    title: 'Gestión de programas',
    description: 'Crea y edita programas, asigna permisos y gestiona inscripciones y solicitudes.',
  },
  duplicates: {
    title: 'Rutinas duplicadas',
    description: 'Revisa y elimina las copias de rutinas con la misma configuración.',
  },
  'exercise-duplicates': {
    title: 'Ejercicios duplicados',
    description: 'Consulta todos los ejercicios del banco y elimina duplicados o registros innecesarios.',
  },
  reports: {
    title: 'Reportes',
    description: 'Consulta los indicadores globales, ordénalos y expórtalos a PDF.',
  },
}

/** Panel de administración con usuarios, sedes, rutinas, reportes y cierre de sesión. */
function AdminPage() {
  const { session, logout } = useAuthSession()
  const [activeSection, setActiveSection] = useState<AdminSection>('users')
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const page = PAGE_CONTENT[activeSection]

  const sidebarGroups: AppSidebarGroup[] = [
    {
      title: 'Administración',
      items: SECTIONS.map((section) => ({
        id: section.id,
        label: section.label,
        icon: section.icon,
      })),
    },
  ]

  const handleSelectSection = (id: string) => {
    setActiveSection(id as AdminSection)
    setIsMenuOpen(false)
  }

  return (
    <PageLayout
      header={
        <div className="flex w-full items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Abrir menú"
              className="rounded-lg p-2 text-[#52716d] hover:bg-[#f1f7f6]"
              onClick={() => setIsMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-xs font-medium text-[#8aa09d]">
                Panel de administración
              </p>
              <p className="text-sm font-bold text-[#315652] sm:text-base">
                {page.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-[#edf7f5] px-3 py-1.5 text-xs font-semibold text-[#08796f] sm:inline-flex">
              Administrador
            </span>
            <div className="grid size-9 place-items-center rounded-full bg-[#004c4c] text-sm font-bold text-white">
              {session?.user.name.slice(0, 1).toUpperCase() ?? 'A'}
            </div>
          </div>
        </div>
      }
      footer={
        <footer className="mx-auto mt-12 flex max-w-360 flex-wrap items-center justify-between gap-3 border-t border-[#e4ecea] px-5 pb-6 pt-5 text-xs text-[#91a29f] sm:px-8 lg:px-10 print:hidden">
          <span>
            © 2026 MatCom Bench Press · Plataforma de gestión de entrenamiento
          </span>
          <span>Panel de administración</span>
        </footer>
      }
    >
      <div className="flex min-h-screen">
        <div className="print:hidden">
          <AppSidebar
            isOpen={isMenuOpen}
            onClose={() => setIsMenuOpen(false)}
            groups={sidebarGroups}
            activeId={activeSection}
            onSelect={handleSelectSection}
            userName={session?.user.name ?? 'Administrador'}
            userRole="Administrador"
            onLogout={logout}
          />
        </div>

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-360 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
            <div className="mb-6">
              <p className="mb-2 text-xs font-bold uppercase tracking-[1.6px] text-[#00a699]">
                Administración general
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#124744] sm:text-[30px]">
                {page.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#718783]">
                {page.description}
              </p>
            </div>

            {activeSection === 'users' && (
              <UsersSection currentUserId={session?.user.idUser ?? 0} />
            )}
            {activeSection === 'locations' && <ManageLocationsSection />}
            {activeSection === 'programs' && <AdminProgramsSection />}
            {activeSection === 'duplicates' && <DuplicateRoutinesSection />}
            {activeSection === 'exercise-duplicates' && (
              <DuplicateExercisesSection />
            )}
            {activeSection === 'reports' && <AdminReportsSection />}
          </div>
        </main>
      </div>
    </PageLayout>
  )
}

export default AdminPage
