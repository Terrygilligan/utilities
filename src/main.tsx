import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { initWebStats } from './lib/webstats.ts'
import { LANG, LANG_EVENT } from './utils/i18n.ts'

document.documentElement.lang = LANG
const root = createRoot(document.getElementById('root')!)
const render = () =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
render()

window.addEventListener(LANG_EVENT, render)

initWebStats()
