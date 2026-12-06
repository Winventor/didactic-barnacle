const { app, BrowserWindow, shell } = require("electron");
const path = require("node:path");

const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;

function isAllowedExternalUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

function isAppNavigation(url) {
  if (DEV_SERVER_URL && url.startsWith(DEV_SERVER_URL)) return true;
  if (url.startsWith("file:")) {
    const allowed = path.join(__dirname, "..", "dist");
    try {
      const filePath = decodeURIComponent(new URL(url).pathname);
      return filePath.startsWith(allowed);
    } catch {
      return false;
    }
  }
  return false;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1120,
    height: 860,
    minWidth: 780,
    minHeight: 640,
    title: "Katern",
    backgroundColor: "#e8eef1",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (isAppNavigation(url)) return;
    event.preventDefault();
    if (isAllowedExternalUrl(url)) {
      shell.openExternal(url);
    }
  });

  if (DEV_SERVER_URL) {
    win.loadURL(DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
