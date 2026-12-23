# StickerGrid WA

Web app single-page responsive (100% statica, senza backend proprietario) per creare, ritagliare ed esportare pacchetti da **9 sticker trasparenti 512×512 px per WhatsApp** a partire da una foto caricata dall'utente.

## Funzionalità principali

1. **Caricamento foto & BYOK (Chiave AI personale)**
   - Caricamento JPG/PNG/WEBP tramite drag & drop, galleria o fotocamera mobile (`capture="user"`).
   - Inserimento opzionale della propria **Gemini API Key** salvata **esclusivamente in `localStorage`** sul dispositivo dell'utente (nessun server intermedio, zero costi centralizzati).
   - Pulsanti per **testare** la chiave (lista modelli senza consumo token), **mostrare/nascondere** e **cancellare** la chiave.
   - **Modalità Locale completa** (senza crediti AI): se non inserisci una chiave AI o esaurisci la quota, puoi caricare una griglia 3×3 già pronta (o usare le griglie demo integrate) e sfruttare ritaglio, trasparenza, bordo bianco ed export ZIP.

2. **Generatore Griglia 3×3 (9 sticker coerenti)**
   - 8 stili preimpostati: *3D Clay / Pixar*, *Chibi / Kawaii*, *Anime*, *Fumetto Italiano / BD*, *Vector Flat con bordo bianco*, *Sketch / Inchiostro*, *Pixel Art*, *Acquerello Pop*.
   - 5 pack tematici di espressioni (*Reazioni Quotidiane*, *Ironia & Ufficio*, *Feste & Brindisi*, *Sport & Fatica*, *Buongiorno / Buonanotte*) più campo per prompt personalizzato.
   - Generazione diretta da browser verso la Gemini API utilizzando la chiave personale dell'utente.

3. **Ritaglio automatico 3×3 & Editor PNG trasparenti**
   - Suddivisione automatica della griglia quadrata in 9 riquadri individuali (con griglia guida regolabile).
   - Editor rapido per ogni singolo sticker: offset X/Y, zoom/crop manuale, bordo bianco opzionale stile WhatsApp (silhouetting via Canvas 2D), rimozione sfondo automatica in browser (flood-fill dai bordi o chroma-key globale) con slider **Tolleranza** e pennelli **Cancella / Ripristina** su HTML5 Canvas.
   - Esportazione di ogni sticker come PNG trasparente **512×512 px**.

4. **Pacchetto WhatsApp & Esportazione ZIP**
   - Metadati personalizzabili (*Nome pacchetto*, *Autore*, *Emoji suggerita per sticker*).
   - Generazione lato client di un archivio `.zip` contenente:
     - `01.png` .. `09.png` (512×512 px trasparenti)
     - `tray.png` (96×96 px per la tray icon WhatsApp)
     - `pack-manifest.json` (struttura pronta per integrazioni native Android/iOS)
   - Modale **Importa su WhatsApp** con spiegazione trasparente dei limiti dei browser web, istruzioni pratiche per iOS/Android e copia rapida dei metadati.

## Sviluppo locale

```bash
npm install
npm run dev
```

## Build statica & Deploy su GitHub Pages

Il progetto è configurato con `base: './'` in `vite.config.ts` e include `public/.nojekyll` per compatibilità immediata con GitHub Pages (sia su dominio root sia su sottocartella `https://<utente>.github.io/<repo>/`).

1. Esegui la build:
   ```bash
   npm run build
   ```
2. Pubblica la cartella `dist/` su GitHub Pages:
   - **Opzione A (GitHub Actions consigliata)**: il workflow `.github/workflows/deploy.yml` è già incluso (Node 22 + installazione automatica compatibile anche senza `package-lock.json`). Vai in *Settings → Pages → Build and deployment → Source* e seleziona **GitHub Actions**.
   - **Opzione B (Branch `gh-pages`)**: pubblica i contenuti di `dist/` sul branch `gh-pages` e attivalo in *Settings → Pages*.

## Note sulla privacy (BYOK)

- La chiave Gemini API non viene mai inviata a server di terze parti: viene salvata solo in `localStorage` nel browser dell'utente (`stickergrid_wa_gemini_key`) e trasmessa direttamente agli endpoint ufficiali Google Generative Language (`generativelanguage.googleapis.com`).
- Le foto e gli sticker elaborati in Modalità Locale restano interamente in memoria nel browser.

## Predisposizione per app nativa futura

Il file `src/lib/whatsappBridge.ts` espone l'interfaccia `WhatsAppStickerPackManifest` conforme allo schema standard del *WhatsApp Sticker Pack Content Provider* (Android) e *WhatsApp Sticker Kit* (iOS), così da poter collegare facilmente un wrapper Capacitor / React Native / Kotlin / Swift in futuro.
