// src/pages/ClientPage.tsx

export default function ClientPage() {
  return (
    <div className="min-h-screen bg-slate-100">
      {/* Barra de navegación simple */}
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">MatCom Bench Press</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-600">Rol: Cliente</span>
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
            C
          </div>
        </div>
      </nav>

      {/* Contenido principal */}
      <main className="p-6 max-w-6xl mx-auto">
        <header className="mb-8">
          <h2 className="text-3xl font-bold text-slate-800">Mi Panel</h2>
          <p className="text-slate-500">Bienvenido. Aquí puedes ver tu progreso y rutinas.</p>
        </header>

        {/* Tarjetas de contenido */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Mi Rutina de Hoy</h3>
            <p className="text-slate-600 text-sm mb-4">Aún no has empezado tu sesión de hoy.</p>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              Empezar entrenamiento
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Mi Progreso</h3>
            <p className="text-slate-600 text-sm">Has completado 3 de 5 sesiones esta semana.</p>
            {/* Aquí luego irá un gráfico */}
            <div className="mt-4 h-2 bg-slate-200 rounded-full">
              <div className="h-2 bg-green-500 rounded-full w-3/5"></div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Mi Perfil</h3>
            <p className="text-slate-600 text-sm mb-4">Mantén tus datos actualizados.</p>
            <button className="text-blue-600 text-sm font-medium hover:underline">
              Editar perfil &rarr;
            </button>
          </div>

        </div>
      </main>
    </div>
  )
}