import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './contexts/AuthContext'
import { PetProvider } from './contexts/PetContext'
import { ConsultationProvider } from './contexts/ConsultationContext'
import { BrowserRouter } from 'react-router-dom'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PetProvider>
          <ConsultationProvider>
            <App />
          </ConsultationProvider>
        </PetProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
