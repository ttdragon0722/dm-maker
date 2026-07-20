import { app, BrowserWindow, nativeTheme } from 'electron'
import { join } from 'node:path'
import { registerExcelIpc } from './ipc/excel'
import { registerImagesIpc } from './ipc/images'
import { registerExportIpc } from './ipc/export'
import { registerSettingsIpc } from './ipc/settings'
import { registerAssetsIpc } from './ipc/assets'

const isDev = !!process.env.ELECTRON_RENDERER_URL

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: 'DM Maker',
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  if (isDev) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL as string)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'light'
  registerExcelIpc()
  registerImagesIpc()
  registerExportIpc()
  registerSettingsIpc()
  registerAssetsIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
