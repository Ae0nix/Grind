# Specifiche – App Scheda Palestra

Documento di specifiche per l'agente di sviluppo. Versione 0.1.

## 1. Obiettivo

Un'app mobile (Android + iOS) per tenere traccia degli allenamenti in palestra, con un'esperienza **simile a un blocco note**: testo, poche icone, nessuna immagine, nessuna animazione, nessun elemento superfluo. Si apre, si vede il giorno, si scrive peso e ripetizioni, si chiude.

Principi guida:

- **Semplicità prima di tutto**: ogni schermata deve essere comprensibile a colpo d'occhio e usabile con una mano, tra una serie e l'altra.
- **Offline-first**: all'inizio tutto è salvato in locale, nessun account, nessun server.
- **Modularità**: l'app deve poter passare da storage locale a un database cloud senza riscrivere logica e interfaccia (vedi sezione 6).
- **Cross-platform**: un'unica codebase per Android e iOS.

## 2. Concetti principali (glossario)

- **Giorno**: un giorno di allenamento della scheda (es. Lunedì – Dorso + Bicipiti + Richiamo Gambe).
- **Esercizio**: una voce del giorno (es. T-Bar Row), con serie×rep target e note tecniche fisse.
- **Variante**: un esercizio alternativo e simile a quello principale, usato quando un macchinario è occupato (massimo 3 per esercizio).
- **Registrazione (entry)**: i dati di un singolo allenamento per un esercizio o una variante in una data: elenco di serie, ognuna con peso e ripetizioni.
- **Serie**: coppia peso (kg) + ripetizioni.

## 3. Requisiti funzionali

### 3.1 Giorni di allenamento

- **F-01** La home mostra l'elenco dei giorni della scheda (titolo + sottotitolo, es. «Lunedì – Dorso + Bicipiti + Richiamo Gambe»).
- **F-02** Aprire un giorno mostra l'elenco dei suoi esercizi in ordine.
- **F-03** L'utente può creare, rinominare, riordinare ed eliminare giorni.
- **F-04** Evidenziare in modo discreto (solo testo/icona) il giorno previsto per oggi, se il giorno ha un weekday associato (opzionale).

### 3.2 Esercizi

- **F-05** Ogni esercizio ha: nome, serie target, range di ripetizioni target (es. 4 × 6-8), note tecniche (testo libero, es. «Gomiti in tasca, controlla l'eccentrica»).
- **F-06** L'utente può aggiungere, modificare, riordinare (drag) ed eliminare esercizi in un giorno.
- **F-07** Le note tecniche sono visibili ma discrete (testo piccolo sotto il nome), modificabili.

### 3.3 Registrazione e storico (3 righe)

- **F-08** Per ogni esercizio (e per ogni variante) l'app mostra **le ultime 3 registrazioni**, una per riga, dalla più recente alla meno recente.
- **F-09** Ogni riga contiene solo la data (breve) e le serie nel formato `peso×rep`, separate da un separatore leggero. Esempio: `30×10 · 40×5 · 40×5 · 35×8`. Nessun altro campo obbligatorio.
- **F-10** Se per oggi non esiste ancora una registrazione, in cima compare una riga vuota «Oggi» pronta all'inserimento. Toccandola si apre l'editor inline delle serie.
- **F-11** Editor serie: elenco di righe `peso | rep`, pulsante «+ serie», rimozione serie. Input numerico, peso con passo 0,5 kg, rep intere. Pulsante «Copia ultima volta» che precompila le serie con quelle dell'ultima registrazione.
- **F-12** Quando si salva una registrazione in una nuova data, le righe scorrono: la più vecchia esce dalla vista (vedi decisione D-01 sulla conservazione).
- **F-13** Qualsiasi riga passata è modificabile o eliminabile (correzione di errori).
- **F-14** Nessun timer, nessun grafico, nessun calcolo nella versione 1.

### 3.4 Varianti (funzione chiave)

- **F-15** Ogni esercizio può avere **fino a 3 varianti**, oltre all'esercizio principale.
- **F-16** Le varianti si consultano con **swipe orizzontale** sulla scheda dell'esercizio: pagina 1 = esercizio principale, pagine 2-4 = varianti. Un indicatore a puntini discreto mostra quante pagine ci sono e dove ci si trova (le pagine non create non esistono; l'ultima pagina utile contiene un «+ aggiungi variante» finché non si raggiungono le 3).
- **F-17** Ogni variante ha un proprio nome (es. «Chest press macchina»), le proprie note opzionali e **il proprio storico delle ultime 3 registrazioni**, indipendente dal principale.
- **F-18** **Memoria dell'ultima variante usata.** Se nell'ultimo allenamento di quel giorno l'utente ha registrato una variante invece del principale, la volta successiva la scheda dell'esercizio deve rendere evidente questa informazione senza aprire nulla. Comportamento richiesto:
  - sotto il nome dell'esercizio compare una riga di testo, es. «Ultima volta: Chest press macchina (variante 2)»;
  - la pagina mostrata all'apertura del giorno è comunque quella dell'esercizio principale, per coerenza con la scheda, ma l'indicazione dell'ultima variante è sempre visibile e un tap su di essa porta direttamente alla pagina di quella variante;
  - i puntini dell'indicatore marcano con un simbolo (es. punto pieno) la pagina usata l'ultima volta.
- **F-19** Se si registra sia il principale sia una variante nello stesso giorno, vale come «ultima usata» quella registrata per ultima.
- **F-20** Varianti eliminabili e rinominabili; eliminarne una chiede conferma e cancella anche il suo storico.

### 3.5 Gestione dati

- **F-21** Esportazione e importazione dell'intero dataset in un unico file JSON (backup manuale, condivisibile dal menu di sistema).
- **F-22** Al primo avvio l'app può importare la scheda iniziale (vedi appendice A) oppure partire vuota.

## 4. Linee guida UX/UI («stile blocco note»)

- Tipografia di sistema, una sola famiglia, 2-3 dimensioni (titolo, testo, testo piccolo per note e date).
- Palette quasi monocromatica: sfondo chiaro/scuro (segue il tema di sistema), un solo colore d'accento usato con parsimonia.
- Nessuna immagine, nessuna illustrazione, nessuna animazione personalizzata; solo le transizioni native di navigazione e lo swipe.
- Icone solo funzionali e in numero minimo (aggiungi, modifica, elimina, indietro, menu).
- Liste e righe separate da linee sottili, nessuna card con ombre.
- Target di tocco comodi (almeno 44 pt) perché si usa tra una serie e l'altra.
- Tastiera numerica per peso e rep; passaggio rapido da un campo all'altro.
- Lingua dell'interfaccia: italiano (testi centralizzati in un file di stringhe per una futura localizzazione).

### Schermate

1. **Home / Giorni**: elenco dei giorni, pulsante «+ giorno», menu (esporta/importa, impostazioni).
2. **Giorno**: elenco degli esercizi; ogni esercizio è un blocco con nome, target, note, indicazione ultima variante e le 3 righe di storico (più la riga «Oggi»). Swipe orizzontale sul blocco per le varianti.
3. **Editor serie** (inline o bottom sheet semplice): inserimento serie di una registrazione.
4. **Modifica esercizio**: nome, serie×rep target, note, gestione varianti.
5. **Impostazioni**: unità (kg, fisso per ora), tema, backup.

## 5. Modello dati

Tutti gli identificatori sono UUID generati sul client, così in futuro i dati possono essere sincronizzati col cloud senza conflitti di chiave. Ogni entità ha `createdAt`, `updatedAt` e `deletedAt` (soft delete, utile alla futura sincronizzazione).

- **Day**: `id`, `title`, `subtitle`, `weekday` (opzionale, 1-7), `order`.
- **Exercise**: `id`, `dayId`, `name`, `targetSets`, `targetRepsMin`, `targetRepsMax`, `notes`, `order`.
- **Variant**: `id`, `exerciseId`, `name`, `notes`, `slot` (1-3). Vincolo: massimo 3 per esercizio.
- **LogEntry**: `id`, `exerciseId`, `variantId` (null = esercizio principale), `date` (data locale, ISO), `sets` (lista ordinata di `{weightKg, reps}`).
- **Meta**: `schemaVersion`, `deviceId`.

Regole:

- Query «ultime 3»: ultime 3 `LogEntry` non cancellate per coppia (`exerciseId`, `variantId`), ordinate per `date` decrescente.
- Query «ultima variante usata»: la `LogEntry` più recente tra tutte quelle dell'esercizio (principale e varianti) determina la variante da evidenziare.
- Più registrazioni nella stessa data per la stessa coppia (`exerciseId`, `variantId`) non sono ammesse: si modifica quella esistente.

**Decisione D-01 (conservazione)**: il database conserva **tutto lo storico**, la UI ne mostra solo le ultime 3 righe. Costa praticamente zero in spazio e permette in futuro grafici e statistiche senza migrazioni. Se si preferisce cancellare fisicamente quanto eccede le 3, è un cambio di una riga nel repository.

## 6. Architettura (modulare ed espandibile)

Architettura a strati, con dipendenze che puntano sempre verso il basso:

1. **UI (presentazione)**: schermate e componenti. Non conosce database né rete; parla solo con i servizi di dominio.
2. **Dominio (servizi e casi d'uso)**: logica pura e senza dipendenze dalla piattaforma, es. `getLastThreeEntries`, `saveEntry`, `getLastUsedVariant`, `addVariant` (con controllo del limite di 3), `reorderExercises`. Interamente testabile con unit test.
3. **Repository (interfacce)**: contratti astratti, es. `DayRepository`, `ExerciseRepository`, `LogRepository`. Il dominio dipende solo da queste interfacce.
4. **Implementazioni dei repository** (sostituibili):
   - `LocalSqliteRepository` (versione 1, tutto su dispositivo);
   - `RemoteRepository` (futuro, es. Supabase/Firebase/API propria);
   - `SyncRepository` (futuro): wrapper che legge/scrive in locale e sincronizza in background col remoto.
5. **Composizione**: un unico punto (dependency injection semplice o factory) dove si decide quale implementazione usare. Passare dal locale al cloud deve richiedere di cambiare solo questo punto.

Altre regole per l'espandibilità:

- Migrazioni di schema versionate fin dal primo giorno (`schemaVersion`).
- Formato JSON di import/export documentato e versionato: è anche la base per un'eventuale migrazione verso il cloud.
- Nessuna logica di business dentro i componenti UI.
- Stringhe in un file dedicato; tema/colori in un unico modulo di design token.
- Struttura cartelle per funzionalità (es. `features/days`, `features/exercises`, `features/log`, `features/variants`) più `core/` (modelli, repository, db) e `shared/` (UI base).

## 7. Stack consigliato

**Raccomandazione: React Native con Expo + TypeScript.**

Motivi: una sola codebase per iOS e Android, sviluppo rapido, buon supporto per lo swipe orizzontale (paginazione nativa) e per liste riordinabili, `expo-sqlite` per lo storage locale, build e distribuzione semplificate con EAS (anche per TestFlight/Play Store interno), TypeScript ottimo per modellare le interfacce dei repository. Ottimo anche per un agente di sviluppo per la vastità di esempi e librerie.

Alternativa valida: **Flutter (Dart)**: UI molto uniforme tra le due piattaforme e ottime prestazioni; è la scelta da preferire se si vuole il controllo totale del rendering. Per un'app minimale come questa le due opzioni sono equivalenti; la raccomandazione per Expo si basa su ecosistema e velocità.

Librerie indicative (a discrezione dell'agente, privilegiando poche dipendenze): `expo-sqlite`, un piccolo state manager (Zustand o semplice context + hook), `react-navigation`, `react-native-pager-view` (o `FlatList` orizzontale con paging) per lo swipe, una libreria di drag-and-drop per il riordino, `expo-file-system` + `expo-sharing` per l'export/import.

## 8. Requisiti non funzionali

- Avvio rapido e funzionamento completo senza connessione.
- Nessun dato lasciato fuori dal dispositivo nella versione 1; nessun tracciamento, nessun account.
- Nessuna perdita di dati: salvataggio immediato a ogni modifica (autosave), come un blocco note.
- Supporto tema chiaro/scuro e dimensioni testo di sistema (accessibilità di base).
- Copertura di test: unit test sul dominio (soprattutto limite 3 varianti, query ultime 3, ultima variante usata) e test del repository SQLite; qualche test di integrazione sui flussi principali.

## 9. Roadmap proposta

1. **Fase 1 – Fondamenta**: progetto, struttura a strati, modelli, interfacce dei repository, implementazione SQLite, migrazioni, seed della scheda.
2. **Fase 2 – Core**: home dei giorni, schermata giorno, registrazione con le 3 righe, editor serie, «Copia ultima volta».
3. **Fase 3 – Varianti**: swipe, gestione varianti, indicazione dell'ultima variante usata.
4. **Fase 4 – Gestione scheda**: CRUD di giorni ed esercizi, riordino, export/import JSON.
5. **Fase 5 – Rifinitura**: tema, accessibilità, test, build per iOS e Android.
6. **Futuro** (fuori scope della v1): backend cloud + sincronizzazione, grafici di progressione, timer di recupero, note per riga, unità lbs, notifiche.

## 10. Fuori scope della versione 1

Account e login, cloud, grafici, timer, immagini o video degli esercizi, animazioni, social, calcolo automatico di volume/1RM, suggerimenti automatici di carico.

## 11. Assunzioni e punti da confermare

Ho fatto queste assunzioni; ognuna è modificabile:

1. **Cosa è una «riga»**: dalla scheda risulta che in un allenamento si fanno più serie (es. `30Kg/10 – 40Kg/5 – 40Kg/5 – 35/8`). Ho quindi inteso che **una riga = un allenamento**, contenente tutte le sue serie in formato `peso×rep`. Se invece volevi una riga = una singola serie, il modello cambia leggermente (da confermare).
2. **Note libere per riga**: nella scheda ci sono commenti tipo «buon ROM per 2 poi un po' na merda». La specifica v1 prevede solo peso e rep, come richiesto; propongo però un campo nota breve opzionale per riga come miglioria (da decidere).
3. **Riga «Oggi»** in più rispetto alle 3 passate (vedi F-10); in alternativa «Oggi» occupa una delle 3 righe.
4. **Conservazione dello storico** completo con vista a 3 righe (D-01).
5. **Stack**: Expo + TypeScript (sezione 7).
6. Una variante con lo stesso nome in due esercizi diversi è trattata come due varianti indipendenti.

## Appendice A – Scheda iniziale (seed)

Formato: Nome – serie × rep target – note tecniche. Le registrazioni indicate sono lo storico attuale da importare come ultima registrazione (con data di importazione), facoltativo.

### Lunedì – Dorso (Spessore) + Bicipiti + Richiamo Gambe

- T-Bar Row – 4 × 6-8 – Esercizio principale. Carico pesante, rom completo. Ultima: 30×10, 40×5, 40×5, 35×8.
- Lat machine presa larga – 3 × 8-10 – Gomiti in tasca, controlla l'eccentrica. Ultima: 47×8.
- Pulley (triangolo) – 3 × 10-12 – Con straps. Concentrati sullo strizzare le scapole. Ultima: 53 e 47.
- Curl panca inclinata – 3 × 8-10 – Massimo allungamento del bicipite in basso. Su panca Scott con schiena poggiata. Ultima: 8×12, 8×12, 12×9.
- Curl a martello – 2 × 10-12 – Focus sul brachioradiale. Ultima: 12×8.
- Leg extension (richiamo) – 3 × 12-15 – Movimento fluido, non a cedimento. Serve a vascolarizzare.

### Martedì – Petto (Spinta) + Spalle + Tricipiti

- Panca piana (bilanciere o manubri) – 4 × 6-8 – Focus forza. Spinta esplosiva, discesa controllata. Ultima: 52,5×10, 55×8, 50.
- Panca inclinata (multipower) – 3 × 8-10 – Isola bene il petto alto in sicurezza. Ultima: manubri 14×12, 17,5×7.
- Lento avanti (manubri o multipower) – 3 × 8-10 – Il carico sarà inferiore perché arrivi dal petto, è giusto così. Ultima: multipower 10, ultima serie 7,5.
- Croci ai cavi o pectoral machine – 3 × 12-15 – Massimo allungamento e contrazione di picco. Ultima: 30 (macchina), croci con 10.
- Alzate laterali ai cavi – 4 × 10-15 – Ultima serie con stripping (drop set) per sfinire il deltoide. Ultima: 7,5×12.
- Tricipiti alla corda (pushdown) – 3 × 10-12 – Tieni i gomiti bloccati lungo i fianchi. Ultima: 29×12, 35×10, 37×9, 37×8.

### Giovedì – Gambe (Forza e Ipertrofia)

- Squat (bilanciere) o hack squat – 4 × 6-8 – Esercizio fondamentale. Scendi sotto il parallelo.
- Stacchi rumeni (RDL) con bilanciere – 3 × 8-10 – Usa le straps se la presa cede prima dei femorali.
- Leg press – 3 × 10-12 – Lavoro di volume sui quadricipiti. Piedi bassi e vicini.
- Leg extension – 3 × 12-15 – Contrazione di 1 secondo nel punto di massima estensione.
- Leg curl (sdraiato o seduto) – 3 × 10-12 – Movimento controllato.
- Calf (polpacci) in piedi o pressa – 4 × 12-15 – Pausa di 2 secondi in massimo allungamento in basso.

### Venerdì – Dorso (Ampiezza) + Spalle + Braccia + Richiamo Petto

- Lat machine presa stretta (o neutra) – 3 × 8-10 – Con straps. Tira al petto, non alla pancia. Ultima: 41×12, 41×10, 47×8, 53×8.
- Row machine (chest supported) – 4 × 8-10 – Tira di gomito, tieni la schiena compatta sul pad. Ultima: 10×10, 15×10, 15×10, 15×10.
- Face pull ai cavi – 3 × 12-15 – Focus su deltoidi posteriori e trapezio medio/basso. Ultima: 10×10, 7×15.
- Pectoral machine (richiamo petto) – 3 × 12-15 – Non tiri a cedimento, serve per allungare il muscolo e pompare sangue.
- Alzate laterali manubri – 3 × 12-15 – Richiamo leggero per mantenere le spalle piene. Ultima: 8×10.
- French press o estensioni dietro nuca – 3 × 8-10 – Lavoro in massimo allungamento per il capo lungo. Ultima: 5×12.
- Curl ai cavi (bicipiti) – 3 × 10-12 – Tensione continua per tutto il movimento. Ultima: 29×12, 31×12, 31×9.

Nota per l'importazione: dove la scheda originale contiene commenti liberi o dati incompleti (es. «skippata», «carico allenante 60 kg un paio di rep», «70 kg fallito»), l'agente importa solo le serie con peso e rep chiari e lascia le altre fuori; il seed è facoltativo e non deve bloccare lo sviluppo.
