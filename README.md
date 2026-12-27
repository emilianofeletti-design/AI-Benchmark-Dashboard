# AIBenchmark Atlas — Confronto Prestazioni & Cronologia Modelli AI (2018–2026)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![100% Client-Side](https://img.shields.io/badge/Architecture-100%25%20Client--Side-emerald.svg)](#architettura--privacy)
[![Zero API Keys](https://img.shields.io/badge/API%20Keys-Zero%20Required-amber.svg)](#audit-risorse-free--open-source)

**AIBenchmark Atlas** è una web application **100% open-source e client-side** progettata per essere ospitata gratuitamente su **GitHub Pages**. Permette di esplorare, confrontare e simulare le prestazioni accademiche, i punteggi Arena ELO, la velocità di inferenza e i costi per milione di token di oltre **360 modelli AI** (dai pionieri *GPT-1*, *GPT-2*, *GPT-3* del 2018–2020 fino ai modelli frontier del 2026).

---

## Caratteristiche Principali

1. **Analisi Visiva Interattiva (`Chart.js` + Zoom/Pan)**:
   - **Radar Multi-Dimensionale**: confronto diretto fino a 6 modelli contemporaneamente su *MMLU-Pro*, *GPQA Diamond*, *SWE-bench Verified*, *LiveCodeBench*, *MATH-500* e *HumanEval+*.
   - **Classifica a Barre Orizzontali**: ordinamento dinamico su 10 metriche con valori stampati direttamente sulle barre e codifica cromatica per licenza (*Proprietario* vs *Open-Weight*).
   - **Frontiera di Pareto Qualità / Costo**: grafico a dispersione con tracciamento automatico della curva tratteggiata dei modelli Pareto-efficienti.
2. **Cronologia Video Proporzionale (2018–2026)**:
   - Asse temporale proporzionale ai mesi reali (103 mesi da Giugno 2018 a Dicembre 2026) con curva progressiva dei record mondiali SOTA, binario dedicato ai pionieri pre-2022 (`GLUE`, `LAMBADA`, `MMLU 4-opt`), istogramma della **densità di uscite mensili**, zoom temporale mediante trascinamento sul canvas ed esportazione diretta in **Video `.webm`** o **Immagine `.png` HD**.
3. **Confronto Diretto "Testa a Testa" & Simulatore Costi Mensili**:
   - Matrice differenziale a 2 o 3 modelli con calcolo automatico degli scarti (`+` / `-`) rispetto al modello di riferimento e simulatore del budget mensile API basato sul volume reale di token di Input e Output.
4. **Pesi Personalizzati per Caso d'Uso**:
   - Ricalcolo istantaneo della colonna **Media (%)** nella tabella comparativa secondo 4 profili: *Bilanciato (6 Test)*, *Coding & Agenti*, *Scienza & Math* e *Ragionamento*.
5. **Zero Login, Caching Locale & Condivisione URL (`#hash`)**:
   - Tutte le preferenze, la cache API con TTL configurabile e i modelli personalizzati aggiunti dall'utente vengono salvati esclusivamente in `localStorage`.
   - Il pulsante **Condividi Vista** genera un link `#hash` autocontenuto che permette di condividere su GitHub Pages qualsiasi confronto o filtro attivo senza bisogno di database.

---

## Audit Risorse Free & Open-Source

Prima della pubblicazione su GitHub, il progetto è stato verificato per garantire l'utilizzo **esclusivo di librerie open-source con licenza permissiva e sorgenti dati pubbliche gratuite senza chiave API**:

### 1. Librerie Software & Dipendenze Runtime

| Pacchetto | Utilizzo nell'App | Licenza | Costo / Vincoli |
| :--- | :--- | :--- | :--- |
| **React 19 & React DOM** | Interfaccia utente dichiarativa e gestione stato | `MIT` | 100% Free & Open-Source |
| **Chart.js 4 & react-chartjs-2** | Grafici Radar, Barre e Scatter Pareto su Canvas HTML5 | `MIT` | 100% Free & Open-Source |
| **chartjs-plugin-zoom & Hammer.js** | Zoom con rotellina, pinch e selezione box sui grafici | `MIT` | 100% Free & Open-Source |
| **Tailwind CSS v4** | Sistema di design utility-first con tema Chiaro/Scuro | `MIT` | 100% Free & Open-Source |
| **Lucide React** | Set di icone vettoriali tecniche | `ISC` (compatibile MIT) | 100% Free & Open-Source |
| **Vite & TypeScript** | Build statica ottimizzata per GitHub Pages e tipizzazione | `MIT` / `Apache-2.0` | 100% Free & Open-Source |

### 2. Font Tipografici

| Font | Ruolo | Licenza | Sorgente |
| :--- | :--- | :--- | :--- |
| **Plus Jakarta Sans** | Titoli e intestazioni tecniche | `SIL Open Font License 1.1` | Google Fonts (Free) |
| **DM Sans** | Corpo del testo e controlli UI | `SIL Open Font License 1.1` | Google Fonts (Free) |
| **JetBrains Mono** | Valori numerici tabulari (`tabular-nums`), prezzi ed ELO | `SIL Open Font License 1.1` | Google Fonts (Free) |

### 3. Sorgenti Dati & API Live (100% Gratuite e Senza Chiave API)

L'applicazione interroga direttamente dal browser soltanto endpoint pubblici con CORS aperto che **non richiedono registrazione né token segreti**:

1. **OpenRouter Public Models API** (`https://openrouter.ai/api/v1/models`) — Endpoint pubblico gratuito e senza autenticazione per scoprire in tempo reale tutti i nuovi modelli rilasciati, la finestra di contesto (`context_length`) e i prezzi per milione di token (`pricing.prompt`, `pricing.completion`).
2. **ALL-Bench Open Leaderboard** (`https://raw.githubusercontent.com/final-bench/ALL-Bench-Leaderboard/main/all_bench_leaderboard_v2.1.json`) — Repository pubblico su GitHub con punteggi multi-benchmark (*MMLU-Pro*, *GPQA Diamond*, *SWE-bench*, *LiveCodeBench*, *MATH-500*, *HumanEval*, *Arena ELO*).
3. **EvanZhouDev Open AI Model Index** (`https://raw.githubusercontent.com/EvanZhouDev/ai-model-index/main/data/llm/gpqa.json` e `math-500.json`) — Dataset open-source su GitHub per la verifica incrociata dei benchmark scientifici e matematici.
4. **Hugging Face Hub Public API** (`https://huggingface.co/api/models`) — API pubblica gratuita per metadati, download e like dei modelli open-weight (*Qwen*, *Llama*, *DeepSeek*, *Mistral*, *GLM*).
5. **Storico Dati JSON Incrementale (`public/data/historical-ledger.json` + Ledger Append-Only)**:
   - L'applicazione mantiene un **registro storico incrementale a 3 livelli** così che nessun modello o punteggio scoperto nel tempo vada mai perso (nemmeno se un'API esterna rimuove un vecchio modello o se si svuota la cache TTL):
     1. **File JSON Incrementale nel Repository (`public/data/historical-ledger.json`)**: caricato automaticamente all'avvio dall'app su GitHub Pages.
     2. **Ledger Incrementale Permanente nel Browser (`aibench_incremental_ledger_v1` in `localStorage`)**: ad ogni sincronizzazione live, i nuovi modelli e i nuovi benchmark verificati vengono fusi in modalità *append-only* (senza mai sovrascrivere un punteggio verificato con `null`).
     3. **Esportazione 1-Click & CLI (`npm run sync:ledger`)**: puoi scaricare il file `historical-ledger.json` aggiornato direttamente dalla UI (*"Scarica JSON Incrementale"*) oppure aggiornarlo da terminale o tramite GitHub Actions con `npm run sync:ledger`.

---

## Installazione, Aggiornamento Storico JSON e Avvio in Locale

Assicurati di avere installato **Node.js 18+** (o **Bun**).

```bash
# 1. Installa le dipendenze
npm install

# 2. Avvia il server di sviluppo locale (http://localhost:3000)
npm run dev

# 3. Aggiorna lo storico JSON incrementale (public/data/historical-ledger.json) dalle API pubbliche
npm run sync:ledger

# 4. Verifica la compilazione TypeScript
npm run lint

# 5. Genera la build statica di produzione nella cartella dist/
npm run build
```

---

## Pubblicazione Gratuita su GitHub Pages

Il file `vite.config.ts` è già configurato con `base: './'`, quindi tutti i percorsi degli asset generati in `dist/` sono relativi e funzionano immediatamente sia su un dominio radice (`https://tuo-utente.github.io/`) sia in una sottocartella (`https://tuo-utente.github.io/nome-repo/`).

### Metodo 1: Aggiornamento Automatico Giornaliero & Deploy via GitHub Actions (Consigliato)
Il repository include già il workflow automatico [`.github/workflows/sync-and-deploy.yml`](./.github/workflows/sync-and-deploy.yml):
1. Carica il codice sul tuo repository GitHub (branch `main`).
2. Vai su **Settings → Pages** → **Build and deployment → Source** e seleziona **GitHub Actions**.
3. Vai su **Settings → Actions → General → Workflow permissions** e verifica che sia attivo **Read and write permissions** (necessario per salvare il commit giornaliero di `public/data/historical-ledger.json`).

Da quel momento, **ogni giorno alle 06:00 UTC** (oppure manualmente con un clic su *Actions → Run workflow*), GitHub Actions:
- interroga automaticamente **OpenRouter**, **Artificial Analysis**, **ALL-Bench**, **EvanZhouDev** e **Hugging Face** (senza alcuna API key),
- integra eventuali nuovi modelli usciti e riallinea i punteggi nel registro incrementale `public/data/historical-ledger.json`,
- esegue il commit automatico dello storico aggiornato e ripubblica il sito statico su **GitHub Pages**.

### Metodo 2: Deploy Manuale dalla cartella `dist/`
```bash
npm run sync:ledger
npm run build
npx gh-pages -d dist
```

---

## Licenza

Distribuito sotto licenza **MIT**. Consulta il file [LICENSE](./LICENSE) per il testo completo.
