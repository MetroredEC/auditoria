import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider, NavLink, Outlet, Navigate } from 'react-router-dom'
import { useAppStore } from './store'
import Dashboard from './pages/Dashboard'
import Auditorias from './pages/Auditorias'
import Asignaciones from './pages/Asignaciones'
import Pedidos from './pages/Pedidos'
import Retro from './pages/Retro'
import Admin from './pages/Admin'
import Config from './pages/Config'
import Login from './pages/Login'

function Shell(){
  const { session, logout, filters, setFilter } = useAppStore()
  if (!session) return <Navigate to="/login" replace />
  const onMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => setFilter('mesISO', e.target.value)
  return (
    <div className="app">
      <aside className="sidebar">
        <h1>Auditoría Médica</h1>
        <nav className="nav" aria-label="Secciones">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/auditorias">Auditorías</NavLink>
          <NavLink to="/asignaciones">Asignaciones</NavLink>
          <NavLink to="/pedidos">Base Pedidos (Alertas)</NavLink>
          <NavLink to="/retro">Retroalimentación</NavLink>
          {session.user.rol==='Admin' && <NavLink to="/admin">Administración</NavLink>}
          <NavLink to="/config">Configuración</NavLink>
        </nav>
      </aside>
      <main>
        <header>
          <div style={{display:'flex', alignItems:'center', gap:12}}>
            <label htmlFor="mes" className="sr-only">Mes</label>
            <input id="mes" className="input" type="month" value={filters.mesISO} onChange={onMonthChange} />
            <span>Mes seleccionado aplica a toda la app</span>
          </div>
          <div style={{display:'flex', alignItems:'center', gap:12}}>
            <button className="btn ghost" onClick={()=>logout()} aria-label="Salir">Salir</button>
          </div>
        </header>
        <div className="container"><Outlet /></div>
      </main>
    </div>
  )
}

function GuardedRoute({children}:{children:React.ReactNode}){
  const { session } = useAppStore()
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

const router = createBrowserRouter([
  { path: '/', element: <Shell />, children: [
    { index: true, element: <Dashboard /> },
    { path: 'auditorias', element: <Auditorias /> },
    { path: 'asignaciones', element: <Asignaciones /> },
    { path: 'pedidos', element: <Pedidos /> },
    { path: 'retro', element: <Retro /> },
    { path: 'admin', element: <Admin /> },
    { path: 'config', element: <Config /> },
  ]},
  { path: '/login', element: <Login /> },
])

useAppStore.getState().loadDefaults().then(()=>{
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode><RouterProvider router={router} /></React.StrictMode>
  )
})
