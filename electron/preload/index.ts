import { contextBridge, ipcRenderer } from 'electron'
import {
  IPC_CHANNELS,
  type AppSettings,
  type AssetCategory,
  type AssetFilePayload,
  type DmMakerApi,
  type SaveFileRequest
} from '../../src/shared/ipc-types'

const api: DmMakerApi = {
  importExcel: () => ipcRenderer.invoke(IPC_CHANNELS.importExcel),
  pickImagesFolder: (fileKeys: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.pickImagesFolder, fileKeys),
  saveFile: (req: SaveFileRequest) => ipcRenderer.invoke(IPC_CHANNELS.saveFile, req),
  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.getSettings),
  updateSettings: (patch: Partial<AppSettings>) =>
    ipcRenderer.invoke(IPC_CHANNELS.updateSettings, patch),
  pickAssetsLibraryDir: () => ipcRenderer.invoke(IPC_CHANNELS.pickAssetsLibraryDir),
  importAsset: (category: AssetCategory) =>
    ipcRenderer.invoke(IPC_CHANNELS.importAsset, category),
  importAssetFiles: (category: AssetCategory, files: AssetFilePayload[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.importAssetFiles, category, files),
  listAssets: (category: AssetCategory) => ipcRenderer.invoke(IPC_CHANNELS.listAssets, category)
}

contextBridge.exposeInMainWorld('api', api)
