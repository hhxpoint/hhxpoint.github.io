import React from 'react'
import ReactDOM from 'react-dom/client'

// 自托管字体：离线可用、打印稳定，且符合主站「无第三方运行时」的规范。
import '@fontsource-variable/inter/standard.css'
import '@fontsource/source-serif-4/latin-400.css'
import '@fontsource/source-serif-4/latin-600.css'
import '@fontsource/source-serif-4/latin-400-italic.css'
import '@fontsource/jetbrains-mono/latin-400.css'

import './styles/fonts.css'
import './styles/app.css'
import './styles/resume.css'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
