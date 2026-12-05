import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Layout from './Layout'
import { createBrowserRouter, createRoutesFromElements, RouterProvider, Route } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { SettingsProvider } from './context/SettingsContext.jsx'

// Routes are split into separate chunks so the initial app shell stays small.
// This matters most when the app is opened from a phone over the shop Wi-Fi.
const DashBoard = lazy(() => import('./Components/DashBoard.jsx'))
const Home = lazy(() => import('./Components/Home.jsx'))
const Add = lazy(() => import('./Components/Add.jsx'))
const Inventory = lazy(() => import('./Components/Inventory.jsx'))
const Ledger = lazy(() => import('./Components/Ledger.jsx'))
const Insights = lazy(() => import('./Components/Insights.jsx'))
const Settings = lazy(() => import('./Components/Settings.jsx'))
const Registers = lazy(() => import('./Components/Registers.jsx'))
const DiscountAdvisor = lazy(() => import('./Components/DiscountAdvisor.jsx'))

const routeFallback = (
  <div className="flex min-h-[60vh] items-center justify-center px-6">
    <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
      Loading…
    </div>
  </div>
)

const page = (element) => (
  <Suspense fallback={routeFallback}>
    {element}
  </Suspense>
)

let router = createBrowserRouter(
  createRoutesFromElements(
    <Route path = '/' element={<Layout/>}>
      <Route path = '' element= {page(<DashBoard />)}/>
      <Route path = 'billing' element= {page(<Home />)}/>
      <Route path = 'add' element= {page(<Add />)}/>
      <Route path = 'inventory' element = {page(<Inventory />)}/>
      <Route path = 'ledger' element = {page(<Ledger />)}/>
      <Route path = 'insights' element = {page(<Insights />)}/>
      <Route path = 'settings' element = {page(<Settings />)}/>
      <Route path = 'registers' element = {page(<Registers />)}/>
      <Route path = 'discount-advisor' element = {page(<DiscountAdvisor />)}/>
    </Route>
  )
);


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <SettingsProvider>
        <RouterProvider router= {router} />
      </SettingsProvider>
    </ThemeProvider>
  </StrictMode>,
)
