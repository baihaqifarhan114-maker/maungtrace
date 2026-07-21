import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// StrictMode sengaja dilepas: mencegah double-init WebGL context three.js di dev.
createRoot(document.getElementById('root')).render(<App />)
