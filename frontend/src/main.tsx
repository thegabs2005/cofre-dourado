import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
document.documentElement.dataset.theme = localStorage.getItem('tema') ?? 'dark'
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')
createRoot(document.getElementById('root')!).render(<App />)
