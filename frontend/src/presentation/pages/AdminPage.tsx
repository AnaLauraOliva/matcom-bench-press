import { useState } from 'react'

import AdminProgramsSection from '../components/admin/AdminProgramsSection'
import AdminReportsSection from '../components/admin/AdminReportsSection'
import DuplicateRoutinesSection from '../components/admin/DuplicateRoutinesSection'
import ManageLocationsSection from '../components/admin/ManageLocationsSection'
import UsersSection from '../components/admin/UsersSection'
import PageLayout from '../components/layout/PageLayout'
import SectionTabs from '../components/common/SectionTabs'
import { useAuthSession } from '../contexts/useAuthSession'

const TABS = [
  { id: 'users', label: 'Usuarios' },
  { id: 'locations', label: 'Sedes' },
  { id: 'programs', label: 'Programas' },
  { id: 'duplicates', label: 'Rutinas duplicadas' },
  { id: 'reports', label: 'Reportes' },
] as const

type AdminTab = (typeof TABS)[number]['id']

const PAGE_CONTENT: Record<AdminTab, { title: string; description: string }> = {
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
  reports: {
    title: 'Reportes',
    description: 'Consulta los indicadores globales, ordénalos y expórtalos a PDF.',
  },
}

/** Panel de administración con usuarios, sedes, rutinas, reportes y cierre de sesión. */
function AdminPage() {
  const { session, logout } = useAuthSession()
  const [activeTab, setActiveTab] = useState<AdminTab>('users')

  return (
    <PageLayout
      header={
        <div className="flex w-full min-w-0 items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8aa09d]">
              Panel de administración
            </p>
            <p className="text-sm font-bold text-[#315652] sm:text-base">
              Bienvenido, {session?.user.name}
            </p>
          </div>
          <button
            onClick={logout}
            className="shrink-0 rounded-lg border border-[#dce8e7] px-4 py-2.5 text-sm font-bold text-[#315652] transition hover:bg-[#f4f8f7]"
          >
            Cerrar sesión
          </button>
        </div>
      }
    >
      <div className="mx-auto max-w-360 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#214c48]">
            {PAGE_CONTENT[activeTab].title}
          </h1>
          <p className="mt-1 text-sm text-[#7b928e]">
            {PAGE_CONTENT[activeTab].description}
          </p>
        </div>

        <SectionTabs
          tabs={TABS}
          activeId={activeTab}
          ariaLabel="Secciones del panel de administración"
          idPrefix="admin"
          onChange={setActiveTab}
        />

        <div
          role="tabpanel"
          id={`admin-panel-${activeTab}`}
          aria-labelledby={`admin-tab-${activeTab}`}
          className="pt-5"
        >
          {activeTab === 'users' && (
            <UsersSection currentUserId={session?.user.idUser ?? 0} />
          )}
          {activeTab === 'locations' && <ManageLocationsSection />}
          {activeTab === 'programs' && <AdminProgramsSection />}
          {activeTab === 'duplicates' && <DuplicateRoutinesSection />}
          {activeTab === 'reports' && <AdminReportsSection />}
        </div>
      </div>
    </PageLayout>
  )
}

export default AdminPage