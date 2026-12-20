const { app, BrowserWindow, shell, session } = require('electron')
const path = require('node:path')

const hosts = new Set([
  'pib.gov.in', 'en.wikipedia.org', 'nhai.gov.in', 'rbidocs.rbi.org.in',
  'commons.wikimedia.org',
  'www.nhsrcl.in',
  'ncrtc.in',
  'watermetro.co.in',
  'www.naturalearthdata.com',
  'www.openstreetmap.org', 'openinframap.org', 'www.openrailwaymap.org',
  'leafletjs.com',
  'creativecommons.org',
  'data.gov.in',
  'energy.economictimes.indiatimes.com',
])
function openSource(url) {
  const link = URL.parse(url)
  if (link?.protocol === 'https:' && hosts.has(link.host) && !link.username && !link.password) {
    shell.openExternal(link.href)
  }
}

function createWindow() {
  const win = new BrowserWindow({
    title: 'Bharat Tracker',
    width: 1440,
    height: 940,
    minWidth: 920,
    minHeight: 640,
    autoHideMenuBar: true,
    backgroundColor: '#f7f9fc',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  win.removeMenu()
  win.webContents.setWindowOpenHandler(({ url }) => {
    openSource(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    event.preventDefault()
    openSource(url)
  })
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false),
  )
  session.defaultSession.setUserAgent(
    session.defaultSession.getUserAgent() +
      ' BharatProjectsTracker/1.0 (https://github.com/KSPKtechStudios/BharatProjectsTracker)',
  )
  createWindow()
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow()
  })
})
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
