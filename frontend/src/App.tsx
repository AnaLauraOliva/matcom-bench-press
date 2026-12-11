// src/App.tsx
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import ClientPage from './pages/client_Page'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Página temporal de inicio mientras tu compañero hace la Landing */}
        <Route path="/" element={
          <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white">
            <h1 className="text-3xl mb-4">Página de inicio (En construcción)</h1>
            <Link to="/client" className="bg-blue-600 px-6 py-2 rounded-lg hover:bg-blue-500">
              Ir al Panel del Cliente
            </Link>
          </div>
        } />
        
        {/* La página que acabas de crear */}
        <Route path="/client" element={<ClientPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App