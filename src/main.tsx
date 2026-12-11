import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import fontUrl from '@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2?url'
import './styles/tokens.css'
import './styles/global.css'
import App from './App'

const font = new FontFace('Hanken Grotesk', `url(${fontUrl})`, { weight: '100 900' })
document.fonts.add(font)
void font.load()

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
