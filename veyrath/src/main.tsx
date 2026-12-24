import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AudioRoot } from './audio/AudioRoot'
import GameShell from './GameShell.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AudioRoot><GameShell /></AudioRoot>
  </StrictMode>,
)
