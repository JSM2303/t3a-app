const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("puerta", {
  entrar: (modo) => ipcRenderer.invoke("puerta-entrar", modo),
  aviso: () => ipcRenderer.invoke("puerta-aviso"),
});
