import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { ProfileRoot } from './profiles/ProfileRoot'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProfileRoot />
  </StrictMode>,
)
