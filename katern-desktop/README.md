# Katern (macOS-app / DMG)

Desktopversie van Katern: plak tekst of Markdown en download een EPUB.

> **Belangrijk:** een `.dmg` moet je op een **Mac** bouwen. Op Linux/Windows kan electron-builder geen echte macOS-DMG maken.

## Op je Mac

```bash
cd katern-desktop
npm install
npm run dist:mac
```

Het installer-bestand staat daarna in:

`katern-desktop/release/Katern-1.0.0.dmg`

Open de DMG → sleep **Katern** naar Programma’s.

Omdat de app niet notarized/gesigneerd is, kan macOS bij de eerste start vragen om te bevestigen: **Systeeminstellingen → Privacy en beveiliging → Toch openen**.

## Lokaal ontwikkelen

Alleen de web-UI:

```bash
npm run dev
```

Als Electron-venster:

```bash
npm run dev:desktop
```

## Alternatief zonder DMG

De webversie (na merge van de PR):  
https://winventor.github.io/didactic-barnacle/epub/
