import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

// 拖曳檔案到接收區以外的地方時，Electron 預設會導航到該檔案（等於整個 App 消失）。
// 這裡在 window 層兜底攔掉；接收區的 React handler 掛在 root 內，會先於此處執行
const swallowDrop = (event: DragEvent) => event.preventDefault()
window.addEventListener('dragover', swallowDrop)
window.addEventListener('drop', swallowDrop)

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
