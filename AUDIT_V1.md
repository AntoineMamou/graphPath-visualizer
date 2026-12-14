# Audit V1 — AlgoVizor (Branche `dev`)

**Objectif :** Livrer une V1 présentable et 100 % fonctionnelle le plus rapidement possible.  
**Périmètre analysé :** Analyse statique complète (HTML / CSS / JS / Python / Tests) et audit live Playwright sur `http://localhost:5500` en Desktop (`1440×900`) et Mobile (`390×844`).

---

## 1. Analyse statique du code (HTML / CSS / JS)

### 1.1 État Git & Branche active
- **Branche courante :** `dev` (vérifié via `git branch --show-current`).
- **Modifications locales non commitées détectées (`git status -s`) :**
  - Modifiés : `index.html`, `js/bootstrap.js`, `js/core/AppRegistry.js`, `js/core/CanvasEngine.js`, `js/features/automata/AutomataEditor.js`, `js/features/graphs/GraphEditor.js`, `js/ui/automata-ui.js`, `package.json`, `package-lock.json`.
  - Non suivis (`??`) : `js/core/Documents/AutomataDocument.js`, `js/core/Documents/TuringMachineDocument.js`, `js/features/automata/GenericAutomataEditor.js`, `js/features/turing/`, `tests/turing-editor.test.js`.
- **Résultats outillage existant (lecture seule) :**
  - `npx vitest run` : **2 tests en échec / 2** dans `tests/turing-editor.test.js` (`ReferenceError: document is not defined` car `jsdom` n'est pas configuré dans Vitest, et le test appelle `normalizeTransition()` / `testWord()` / `editor.nodes` qui n'existent plus dans `TuringMachineEditor`).
  - `npx eslint .` : **4 erreurs** dans `js/core/CanvasEngine.js` (2× `no-empty` aux lignes 103 et 297, 2× `no-unused-vars` pour `x, y` à la ligne 302).

### 1.2 Architecture des modules

| Domaine | Fichiers principaux | Rôle |
| --- | --- | --- |
| **Point d'entrée & Registre** | `index.html`, `js/bootstrap.js`, `js/core/AppRegistry.js` | Câblage ES Modules, exposition des handlers `window.*`, instanciation des éditeurs (`graphs`, `automata`, `turing`, `minimax`, `kmeans`, `knn`, `compression`). |
| **Core & Documents** | `js/core/CanvasEngine.js`, `js/core/Documents/{GraphDocuments,AutomataDocument,TuringMachineDocument,BSTDocument,HeapDocument,ArrayDocument,CompressionDocument}.js` | Moteur SVG générique (pan/zoom/drag/sélection/undo-redo) et modèles de données. |
| **Utilitaires Core** | `js/core/{storage,ShareManager,ExportManager,recorder,GraphLayout,Animation,AnimationFrame,algorithm-runner}.js`, `js/core/utils/graph-parser.js` | Persistance `localStorage`/JSON, partage par URL LZString, export SVG/PNG/WebM/GIF, layout BFS, lecteur d'animation, fetch des scripts Python. |
| **Graphes & Moteur Python** | `js/features/graphs/{GraphEditor,graphGenerator}.js`, `js/engines/{PythonEngine,PythonGraphAPI}.js`, `js/algorithm/PythonGraphAlgorithm.js`, `python_scripts/*.py` | Éditeur de graphes, générateurs (Complete, Bipartite, Grid, Tree, Random, Path), exécution Pyodide et trace d'animation. |
| **Automates** | `js/features/automata/{GenericAutomataEditor,AutomataEditor,NFASimulator,RegexParser,RegexCompiler,EpsilonRemover,Determinizer,DFAMinimizer,RegexExtractor,AutomataEquivalence,AutomataCompleteness}.js`, `js/ui/automata-ui.js` | Éditeur NFA/DFA, test de mot et batch, compilation/extraction regex, élimination ε, déterminisation, minimisation, complétude, équivalence. |
| **Machines de Turing** | `js/features/turing/{TuringMachineEditor,turing-ui}.js`, `js/core/Documents/TuringMachineDocument.js` | Éditeur visuel d'états/transitions `(read → write, L/R)` — **chantier inachevé** (aucun moteur de simulation ni ruban). |
| **Structures de données** | `js/features/datastructures/{bst,heap,array,linkedlist,doublylinkedlist}.js`, `js/algorithm/{BSTAlgorithms,HeapAlgorithms,ArrayAlgorithms}.js`, `js/ui/ds-ui.js` | BST, Min/Max Heap, Array & Sorting, Linked List, Doubly Linked List. |
| **IA & Algos** | `js/features/ai/{MinimaxEditor,KMeansEditor,KNNEditor}.js` | Visualisations Minimax / Alpha-Beta, K-Means, K-NN partageant le même `<svg id="ai-svg-main">`. |
| **Compression** | `js/features/compression/CompressionEditor.js`, `python_scripts/huffman.py` | Arbre de Huffman animé via Pyodide + table des codes et statistiques. |
| **Visualisations & Lecteur** | `js/visualizations/{Visualization,VisualizationFactory,GraphVisualization,PythonTraceVisualization,BSTVisualization,HeapVisualization,ArrayVisualization}.js`, `js/animation/AnimationPlayer.js` | Rendu des frames et lecteur timeline (`Play`, `Pause`, `Step`, `Reset`, `Stop`, `Speed`). |
| **UI & Pages annexes** | `js/ui/{main-ui,ui-controls,editor,resolve_learn_header}.js`, `learn.html`, `docs.html`, `theory/*.html`, `css/{style_final,card-style,learn-header}.css` | Navigation globale, thème clair/sombre, éditeur CodeMirror + terminal XTerm, bibliothèque théorique et doc API. |

### 1.3 Anomalies statiques détectées (`TODO`, fonctions vides, imports/IDs cassés, chantiers inachevés)

1. **`TODO` & code commenté :**
   - `js/features/graphs/GraphEditor.js:271` : `// for compression (TODO : could be refactored)` (couple `GraphEditor.clearCanvas()` à `#comp-player-controls`).
   - `js/ui/ds-ui.js:69` : `//clear: async () => await clearArrayDataStructure(),` commenté pour `array` (aucune action Clear pour Array & Sorting).
   - `index.html:157-162` : `#memory-panel` commenté.
   - `js/ui/ui-controls.js:169` : `// cut: à implémenter dans tes classes Editor si besoin` (Ctrl+X intercepté mais vide).
2. **Stubs / fonctionnalités non implémentées :**
   - `js/ui/ds-ui.js:59` : `ll.search: async () => console.log("Search not yet implemented for Linked List")`, et `dll.search` absent de `DS_ACTIONS` alors que le bouton `Search` reste affiché.
   - `index.html:1603-1608` : boutons `Quick Sort` (`onclick="startQuickSort()"`) et `Merge` (`onclick="startMergeSort()"`) inexistants dans `js/features/datastructures/array.js` et `js/algorithm/ArrayAlgorithms.js`.
   - `js/features/datastructures/array.js:43-72` : `updateArraySize`, `startBubbleSort`, `startInsertionSort` sont exportés mais **jamais attachés à `window`**, rendant tous les `onclick`/`oninput` HTML inopérants.
   - `js/features/turing/TuringMachineEditor.js` & `js/features/turing/turing-ui.js` :
     - `turing-ui.js` appelle `turingApp.nodes`, `turingApp.startSimulation()`, `turingApp.testWord()`, `turingApp.stepSimulation()`, `turingApp.runSimulation()`, qui n'existent **pas** sur `TuringMachineEditor` (les données sont dans `this.document.nodes` / `this.document.edges` héritées de `GenericAutomataEditor`).
     - `clearTuringMachine()` réinitialise `turingApp.nodes = []` au lieu de `turingApp.document.clear()`.
     - Aucun composant DOM de ruban (tape) n'existe dans `#view-turing`.
3. **IDs DOM cassés ou dupliqués :**
   - `js/core/storage.js:78` : `document.getElementById("import-file").click()` — `<input id="import-file">` est **absent** de `index.html`.
   - `js/ui/editor.js:228` : `document.getElementById("graph-canvas")` — le SVG s'appelle `id="canvas"` (fallback sur 400×300).
   - `js/ui/editor.js:264-269` : `parseGraphData()` appelle `editor.visualization.render()` qui n'existe pas sur `GraphEditor` (au lieu de `editor.render()`), et ne met pas à jour `editor.nodeCounter`.
   - `js/ui/ds-ui.js:91` : cherche `document.getElementById("ds-playback-controls")` inexistant (les IDs réels sont `array-player-controls` et `bst-player-controls`).
   - `js/ui/ui-controls.js:227,291` : référence `window.galEditor` au lieu de `codeEditor`.
   - **IDs dupliqués dans `index.html` :** `share-btn` (lignes 294 et 1287), `btn-close-generator` (lignes 2751 et 2861), `viewport` (créé dans chaque SVG par `CanvasEngine.js:24`), `graph-arrow` (inséré dans `#canvas` et `#compression-svg-main`), `auto-node-${id}` / `auto-node-inner-${id}` (partagés entre Automata et Turing).
4. **Globales manquantes & désynchronisation post-refactor :**
   - `index.html:329,332` appelle `ExportManager.exportSVG()` et `ExportManager.exportPNG()` inline, mais `js/core/ExportManager.js` n'expose pas `window.ExportManager = ExportManager`.
   - `js/core/ExportManager.js:193,252` lit `player.history`, alors que `AnimationPlayer.js` stocke les frames dans `player.animation.frames` (`this.history` reste `[]`).
   - **Désynchronisation `AutomataDocument` vs algorithmes d'automates :** `GenericAutomataEditor` stocke `initialState` et `finalStates` dans `AutomataDocument`, tandis que `RegexCompiler`, `EpsilonRemover`, `Determinizer`, `DFAMinimizer`, `RegexExtractor` lisent/écrivent `node.isInitial` / `node.isFinal` sur les objets nœuds, et `automata-ui.js` ne synchronise pas `document.initialState` / `document.finalStates`. De plus, `AutomataDocument` ne surcharge pas `exportJSON()` / `importJSON()`, ce qui casse `Undo` / `Redo` pour les états initiaux/finaux.
   - `index.html:453-471` référence `bellman_ford` (Play, Load, Theory) alors que `python_scripts/bellman_ford.py` et `theory/bellman_ford.html` n'existent pas.
   - `index.html:2796-2852` contient deux modales mortes (`#auto-node-modal` et `#auto-edge-modal`) avec des handlers inexistants (`closeAutoModals`, `deleteAutoNode`, `saveAutoNodeConfig`, `deleteAutoEdge`, `saveAutoEdgeConfig`).
   - `js/ui/main-ui.js` & `js/core/AppRegistry.js` : `ai` et `datastructures` ne sont pas enregistrés dans `AppRegistry` (ce qui laisse `window.activeEditor` sur l'onglet précédent et fausse `Share` et les raccourcis clavier).
   - `js/features/ai/{MinimaxEditor,KMeansEditor,KNNEditor}.js` : les trois éditeurs s'attachent simultanément au même `#ai-svg-main`, doublonnent `initEvents()` de `CanvasEngine`, et `KNNEditor.resetAnimation()` copie le reset de KMeans sans réinitialiser `targetPoint.category` ni `kNearest`.
   - `js/features/datastructures/{bst,heap}.js` : `bstPlayer` et `heapPlayer` s'attachent tous les deux au préfixe `"bst"` (`#bst-btn-play`, etc.), provoquant des doubles écoutes lors de l'utilisation du Heap.
   - Conflit Dark Mode : `main-ui.js` bascule `.dark` sur `document.body`, `ui-controls.js` bascule `.dark` sur `document.documentElement`, et `editor.js:11` teste `document.body.classList.contains("dark-mode")`.

---

## 2. Audit live & UI avec Playwright (`http://localhost:5500`)

### 2.1 Erreurs console navigateur et réseau (404)

| Contexte | Type | Message / Ressource exacte |
| --- | --- | --- |
| Chargement initial `index.html` | Console Error / 404 | `Failed to load resource: the server responded with a status of 404 (Not Found) @ http://localhost:5500/favicon.ico:1` |
| Clic `Export -> to SVG` (ou `to PNG`) | Console Error | `ReferenceError: ExportManager is not defined at HTMLAnchorElement.onclick (http://localhost:5500/:330:22)` |
| Clic `File -> Import JSON` | Console Error | `TypeError: Cannot read properties of null (reading 'click') at importGraph (http://localhost:5500/js/core/storage.js:78:41)` |
| Clic `Bubble Sort` / `Quick Sort` (Array) | Console Error | `ReferenceError: startBubbleSort is not defined` / `ReferenceError: startQuickSort is not defined` |
| Clic onglets `AI & Algos` / `Data Structures` | Console Warning | `L'éditeur ai n'est pas enregistré.` / `L'éditeur datastructures n'est pas enregistré.` (`js/ui/main-ui.js:32`) |
| Clic `Search` sur Linked List | Console Log (stub) | `Search not yet implemented for Linked List` (`js/ui/ds-ui.js:59`) |
| Appel `bellman_ford` (Script / Theory) | Network 404 | `GET /python_scripts/bellman_ford.py => 404`, `GET /theory/bellman_ford.html => 404` |
| Clic `Test Word` / `Run` (Turing Machine) | Exception JS (vérifiée en live) | `TypeError: Cannot read properties of undefined (reading 'length')` (`testTuringWord`), `TypeError: turingApp.testWord is not a function` (`runTuringWord`) |

### 2.2 Bugs visuels / CSS (Desktop `1440×900` vs Mobile `390×844`)

- **Desktop (`1440×900`) :**
  - Pas d'overflow horizontal sur `index.html` (`scrollWidth: 1440`), `learn.html`, `docs.html`.
  - Canevas correctement dimensionnés en Desktop (`#canvas`: `830×650`, `#ai-svg-main` / `#ds-svg-canvas` / `#auto-svg-main` / `#compression-svg-main`: `957×696`).
  - **Bug visuel Turing :** le panneau `#turing-tab-test` est invisible (`display: none`) au chargement de l'onglet Turing Machine faute de classe `.active` ou de `display: block`.
  - **Bug visuel AI & Algos :** le slider `Depth` / `Clusters (K)` (`#ai-depth-slider`) est imbriqué dans `#ai-playback-controls` (`display: none` par défaut), donc inaccessible avant de lancer un algorithme et masqué après `Stop`. En mode `K-NN`, deux sliders K coexistent (`#knn-k-slider` et `#ai-depth-slider` renommé `K (Neighbors)`).
  - **Bug visuel Data Structures :** `#data-setup-controls` (`Array Size: 25`) et les boutons `Insert / Search / Delete` restent affichés même lorsqu'ils ne s'appliquent pas à la structure choisie (ex. `Array Size` affiché pour `BST` / `Heap` / `LL`).
  - **Bulle de statut lecteur Graphes (`#log-display`) :** à l'étape `2 / 9` d'un BFS, le texte disparaît en ne laissant que l'icône boussole quand la frame n'a pas de `message`.

- **Mobile (`390×844`) — Cassé sur toutes les vues :**
  - **Barre de navigation (`.mode-tabs`) :** écrasée à **`clientWidth: 8px`** (`scrollWidth: 797px`) entre le logo et les boutons `Learn` / `Dark Mode` — les onglets de modes sont inutilisables sur mobile.
  - **Graphs :** `scrollWidth: 392px` (> 390px) ; le panneau tiroir `#left-panel` (`width: 480px`, `left: -390px`) déborde de `90px` à droite même fermé, et le canevas SVG est réduit à `275×426px`.
  - **AI & Algos (`scrollWidth: 684px`), Data Structures (`564px`), Automata (`824px`), Turing (`580px`), Compression (`741px`) :** aucun `@media` ne passe `.view-section` en colonne. `.automata-side-panel` garde une largeur fixe de `380px` (`right: 400px`) et pousse le canevas SVG hors écran à `x: 415px` (SVG réduit à `101px`–`360px` hors viewport). Dans Compression, `#comp-player-controls` force `min-width: 400px` en style inline.
  - **`learn.html` :** déborde horizontalement sur mobile (`scrollWidth: 424px` pour `390px`).

### 2.3 Bugs fonctionnels observés en live

- **Graphs :**
  - `Graph Data -> Render Graph` (`parseGraphData()`) met à jour les données en mémoire sans appeler `editor.render()` et sans incrémenter `editor.nodeCounter` ; au clic suivant sur le canvas, un doublon d'ID `"1"` est créé.
  - `Export -> to SVG / to PNG` plante (`ReferenceError: ExportManager is not defined`) ; `to MP4 / to GIF` itère sur `player.history` (toujours vide).
  - `File -> Import JSON` plante (`Cannot read properties of null (reading 'click')`).
  - `Algorithms -> Bellman-Ford` échoue en 404 (`.py` et `.html` manquants).
  - **Fonctionnel après génération/BFS :** la création de nœuds/arêtes au canvas, `Generate -> Complete Graph`, `Run BFS`, `Play / Pause / Step Forward / Step Backward / Reset / Speed` fonctionnent sur Desktop (quelques messages de step vides).
- **Automates :**
  - `Build -> Generate NFA` (`a(a|b)*`) crée 10 nœuds/12 arêtes avec `node.isInitial` / `node.isFinal`, mais `document.initialState` reste `null` et `document.finalStates` reste vide -> aucune flèche initiale ni double cercle affiché, et `Test Word` immédiatement après renvoie `"No initial state defined."`.
  - `Remove ε`, `Determinize`, `Minimize`, `Reveal Regex` échouent ou retournent `∅` sur les automates dessinés manuellement (car ils cherchent `node.isInitial`/`node.isFinal` absents de `AutomataDocument`).
  - `Undo` (`ed.undo()`) ne restaure pas `initialState` / `finalStates`.
  - `Share` n'exporte pas `initialState` / `finalStates` et `ShareManager.loadFromUrl()` ne sait pas hydrater `AutomataDocument`.
- **Turing Machine :**
  - Complètement non fonctionnel (onglet `Test` caché, `testTuringWord` et `runTuringWord` lèvent des `TypeError`, `stepTuringWord` inopérant, `Reset Machine` ne vide pas `document.nodes`, pas de ruban).
- **Data Structures :**
  - **Array & Sorting :** `Bubble Sort`, `Insertion`, `Quick Sort`, `Merge`, `Array Size` slider et `Clear Board` ne fonctionnent pas (handlers non exposés sur `window`, algorithmes Quick/Merge absents, `clear` commenté).
  - **BST / Heap / LL / DLL :** basculer de `Heap` à `LL` laisse l'arbre SVG du Heap affiché tant qu'on n'insère pas de nœud ; `Heap` et `BST` se partagent le même lecteur `#bst-*` ; `LL -> Search` ne fait rien dans l'UI.
- **AI & Algos :**
  - `Minimax` et `K-Means` tournent et animent bien leurs traces une fois lancés, mais `KNN.resetAnimation()` ne réinitialise ni `targetPoint.category` (reste `"A"`) ni `kNearest`.
  - `Share` dans AI partage en réalité le graphe de l'onglet Graphs.
- **Compression (Huffman) :**
  - Fonctionne bien sur Desktop une fois Pyodide prêt (`Run Compression`, `Codes`, `Stats`, `Play/Pause`, `Read Theory` -> 200 OK).
  - Manque une garde si `window.pythonEngine.isReady` est `false` (crash silencieux si clic trop rapide) et `Reset` ne met pas en pause l'animation en cours.

---

## 3. Triage orienté "V1 rapide"

### À masquer pour la V1 (Cut/Hide)

Fonctionnalités trop inachevées ou isolées pour être stabilisées rapidement avant une V1 :

1. **Onglet complet `Turing Machine`** (chantier sans moteur ni ruban) :
   - Masquer le bouton `button.mode-tab-btn[data-target="turing"]` (`index.html:85-87`) et `#view-turing` (`index.html:1302`).
2. **Algorithme `Bellman-Ford` dans Graphs** (`.py` et `.html` absents, 404) :
   - Masquer/retirer le bloc `.algo-item` contenant `bellman_ford` dans `#algo-menu` (`index.html:452-473`).
3. **Tris manquants `Quick Sort` et `Merge` dans Data Structures (`Array & Sorting`)** :
   - Masquer/retirer les boutons `onclick="startQuickSort()"` et `onclick="startMergeSort()"` dans `#ds-sorting-controls` (`index.html:1603-1608`). (Leurs fiches théoriques restent accessibles dans `learn.html`).
4. **Exports vidéo `to MP4` et `to GIF` dans Graphs** (`player.history` obsolète + dépendance worker externe) :
   - Masquer `#btn-export-mp4` et `#btn-export-gif` dans `#export-menu` (`index.html:335-340`), et garder uniquement `to SVG` et `to PNG`.
5. **Bouton `Search` sur Linked List / Doubly Linked List** (non implémenté) :
   - Masquer le bouton `onclick="handleDynamicSearch()"` dans `ds-ui.js` lorsque `type === "ll" || type === "dll"` (ainsi que `Insert/Search/Delete` et `#ds-value-input` lorsque `type === "array"`, et `#data-setup-controls` lorsque `type !== "array"`).
6. **Bouton `Share` dans `AI & Algos`** (`#share-btn-ai`, `index.html:2363-2370`) :
   - Masquer `#share-btn-ai` (les éditeurs AI n'ont pas de désérialisation URL dans `ShareManager`).
7. **Modales mortes dans `index.html`** :
   - Supprimer ou masquer `#auto-node-modal` et `#auto-edge-modal` (`index.html:2796-2852`) qui appellent des fonctions inexistantes.

### P0 — Bloquant V1

1. **Synchronisation `AutomataDocument` ↔ Algorithmes d'automates (`Automata`) :**
   - Dans `js/ui/automata-ui.js` (`generateAutomatonFromRegex`, `removeEpsilonFromAutomaton`, `determinizeAutomaton`, `minimizeAutomaton`, `makeAutomatonComplete`, `handleRevealRegex`) : convertir/synchroniser `document.initialState` et `document.finalStates` avec `node.isInitial` / `node.isFinal` (ou passer `automataApp.getExpandedGraph().nodes` / `nodes` enrichis et réhydrater le document au retour).
   - Dans `js/core/Documents/AutomataDocument.js` : surcharger `exportJSON()` et `importJSON()` pour inclure `initialState` et `finalStates` (Array <-> Set), réparant `Undo` / `Redo`.
   - Dans `AutomataEditor.js` (`getExportData()`) & `main-ui.js` (`ShareManager.loadFromUrl()`) : inclure et restaurer `initialState` et `finalStates`.
2. **Array & Sorting inopérant (`Data Structures`) :**
   - Exposer `updateArraySize`, `startBubbleSort`, `startInsertionSort` sur `window` dans `js/features/datastructures/array.js`.
   - Implémenter `clearArrayDataStructure()` et décommenter `array.clear` dans `js/ui/ds-ui.js:69`.
3. **Graph Data (`Render Graph`) & IDs en doublon (`Graphs`) :**
   - Dans `js/ui/editor.js:228-269` (`parseGraphData`) : remplacer `#graph-canvas` par `#canvas`, appeler `editor.render()` au lieu de `editor.visualization.render()`, et recalculer `editor.nodeCounter` à partir du max ID numérique + 1.
4. **Export SVG/PNG & Import JSON cassés (`Graphs`) :**
   - Exposer `window.ExportManager = ExportManager;` dans `js/core/ExportManager.js`.
   - Ajouter `<input type="file" id="import-file" accept=".json" style="display: none">` dans `index.html` et le relier à `handleFileImport` dans `js/core/storage.js` (`onchange`).
5. **Conflit lecteur `BST` vs `Heap` & changement de structure (`Data Structures`) :**
   - Nettoyer `#ds-viewport` et `#ds-info-panel` lors du changement de `#ds-selector` (`js/ui/ds-ui.js`), et re-rendre la structure sélectionnée (`bst`, `heap`, `ll`, `dll`).
   - Éviter que `bstPlayer` et `heapPlayer` attachent des listeners simultanés sur les mêmes `#bst-btn-*` (un seul lecteur actif ou délégation selon la structure active).
6. **Reset K-NN & conflits d'événements SVG (`AI & Algos`) :**
   - Dans `js/features/ai/KNNEditor.js` (`resetAnimation()`) : réinitialiser `this.targetPoint.category = "UNKNOWN"` et `this.kNearest = []` avant `this.render()`.
   - Garder les handlers souris/wheel du `#ai-svg-main` actifs uniquement pour l'algorithme AI sélectionné (et supprimer le double `initEvents()` dans `MinimaxEditor` / `KMeansEditor`).
7. **Responsive Mobile (`390×844`) complètement cassé :**
   - Corriger `.mode-tabs` dans `css/style_final.css` sous `@media (max-width: 768px)` / `1280px` pour que les onglets restent visibles et scrollables horizontalement au lieu de `8px`.
   - Empiler `.view-section` en `flex-direction: column` sur mobile (`<= 900px`), passer `.automata-side-panel` à `width: 100%`, garantir une hauteur minimale au canevas SVG (`min-height: 350px`), corriger le débordement de `#left-panel` / `#comp-player-controls`, et corriger l'overflow sur `learn.html`.
8. **Protection Pyodide dans `CompressionEditor.runCompression()` :**
   - Vérifier `window.pythonEngine?.isReady` avant d'accéder à `window.pythonEngine.pyodide` et afficher un message clair si le moteur charge encore.
9. **Favicon 404 au chargement :**
   - Ajouter un `<link rel="icon" ...>` (ou `favicon.ico`) pour éliminer l'erreur console 404 systématique sur toutes les pages.

### P1 — Polish rapide (< 15 min)

1. **Dark Mode unifié :** harmoniser `main-ui.js` (`.dark` sur `body`), `ui-controls.js` (`.dark` sur `documentElement`) et `editor.js` (`dark-mode` -> `dark`), et supprimer les 2 listeners redondants sur `#theme-toggle`.
2. **Slider `Depth` / `K` dans `AI & Algos` :** sortir `#ai-param-container` et `#ai-depth-slider` hors de `#ai-playback-controls` pour qu'ils soient réglables avant d'exécuter l'algorithme, et masquer `#ai-param-container` en mode `K-NN` (qui utilise déjà `#knn-k-slider`).
3. **Visibilité conditionnelle des contrôles `Data Structures` :** masquer `#data-setup-controls` hors mode `array`, et masquer `#ds-value-input` / `Insert / Delete` en mode `array`.
4. **Compression `Reset` & bouton théorie :** appeler `this.pause()` dans `#comp-btn-reset`, corriger l'ID typo `btn-hufffman-theory` -> `btn-huffman-theory`, et homogénéiser le texte en anglais (`"Fusion of..."` au lieu de `"et"`).
5. **Enregistrement `AppRegistry` & IDs dupliqués :** supprimer les IDs dupliqués (`share-btn` -> `share-btn-automata`, `btn-close-generator` -> `btn-close-theory`, `viewport` par SVG) et clarifier `window.activeEditor` dans `ai` / `datastructures` pour éviter les warnings console et actions involontaires (`Delete` / `Ctrl+Z` sur un onglet caché).
6. **Nettoyage ESLint / Tests / Logs :**
   - Corriger les 4 erreurs ESLint dans `js/core/CanvasEngine.js` et le template littéral non interpolé `console.log("${p}player-controls")` dans `AnimationPlayer.js:16`.
   - Mettre à jour le `<title>` de `docs.html` (`GraphViz` -> `AlgoVizor`).
   - Ajouter `environment: "jsdom"` (ou adapter `tests/turing-editor.test.js` quand Turing sera repris) et garder le dernier message dans `#log-display` lorsque `frame.message` est `null`.

---

## 4. Plan d'action ordonné (Checklist V1)

### Phase 1 — Masquage des features inachevées (Cut/Hide)
1. [x] **Masquer l'onglet `Turing Machine`** : retirer/cacher `button[data-target="turing"]` et `#view-turing` dans `index.html`, et commenter/retirer l'enregistrement `turing` si inutile au boot.
2. [x] **Retirer `Bellman-Ford` du menu Algorithms** dans `index.html` (`#algo-menu`) pour supprimer les 404.
3. [x] **Masquer `Quick Sort` et `Merge`** dans `index.html` (`#ds-sorting-controls`) tant que non implémentés.
4. [x] **Masquer `to MP4` et `to GIF`** dans `index.html` (`#export-menu`).
5. [x] **Nettoyer les modales mortes** `#auto-node-modal` et `#auto-edge-modal` dans `index.html`.
6. [x] **Masquer `#share-btn-ai`** dans `index.html` et masquer `Search` pour `ll`/`dll` dans `js/ui/ds-ui.js`.

### Phase 2 — Correction des bugs bloquants (P0)
7. [ ] **Réparer le module `Automata`** :
   - Surcharger `exportJSON()` / `importJSON()` dans `js/core/Documents/AutomataDocument.js` pour persister `initialState` et `finalStates`.
   - Synchroniser `initialState` / `finalStates` avec `isInitial` / `isFinal` dans `js/ui/automata-ui.js` (`generateAutomatonFromRegex`, `removeEpsilonFromAutomaton`, `determinizeAutomaton`, `minimizeAutomaton`, `handleRevealRegex`) et dans `AutomataEditor.getExportData()` + `ShareManager.loadFromUrl()`.
8. [ ] **Réparer `Array & Sorting`** : attacher `updateArraySize`, `startBubbleSort`, `startInsertionSort` sur `window` dans `js/features/datastructures/array.js`, implémenter `clearArrayDataStructure()` et l'activer dans `js/ui/ds-ui.js`.
9. [ ] **Réparer `Data Structures` (switch & lecteur)** : nettoyer et réafficher la structure active au changement de `#ds-selector` dans `js/ui/ds-ui.js`, et éviter la double écoute de `bstPlayer` et `heapPlayer` sur `#bst-btn-*`.
10. [ ] **Réparer `Graphs` (`Render Graph`, `Export`, `Import`)** :
    - Corriger `parseGraphData()` dans `js/ui/editor.js` (`#canvas`, `editor.render()`, mise à jour de `editor.nodeCounter`).
    - Exposer `window.ExportManager = ExportManager` dans `js/core/ExportManager.js`.
    - Ajouter `<input type="file" id="import-file" accept=".json" hidden>` dans `index.html` et câbler `handleFileImport`.
11. [ ] **Réparer `AI & Algos`** : corriger `KNNEditor.resetAnimation()` (réinitialiser `targetPoint.category` et `kNearest`), supprimer les doubles `initEvents()` et n'exécuter les événements de `#ai-svg-main` que pour l'éditeur AI actif.
12. [ ] **Sécuriser `CompressionEditor`** : vérifier `window.pythonEngine?.isReady` avant l'appel Pyodide dans `runCompression()`.
13. [ ] **Corriger le responsive Mobile (`390×844`)** dans `css/style_final.css` (header `.mode-tabs`, empilement vertical des `.view-section`, largeur 100 % des panneaux latéraux, hauteur minimale des SVG, `#left-panel`, `#comp-player-controls`) et sur `learn.html`.
14. [ ] **Supprimer le 404 `favicon.ico`** en ajoutant un `<link rel="icon">` (data URI SVG ou fichier icône) dans `index.html`, `learn.html`, `docs.html`.

### Phase 3 — Polish rapide (P1) & Validation finale
15. [ ] **Unifier le Dark Mode** entre `main-ui.js`, `ui-controls.js` et `editor.js` (CodeMirror + XTerm).
16. [ ] **Sortir le slider `Depth / K` (`#ai-depth-slider`)** hors de `#ai-playback-controls` et adapter son affichage en mode `K-NN`.
17. [ ] **Masquer les contrôles non pertinents** dans `Data Structures` (`#data-setup-controls` hors `array`, `#ds-value-input` / `Insert` / `Delete` en mode `array`).
18. [ ] **Corriger `Compression` Reset + typo** (`this.pause()` sur `#comp-btn-reset`, `btn-hufffman-theory`, libellé anglais).
19. [ ] **Supprimer les IDs HTML dupliqués** (`share-btn`, `btn-close-generator`, `#viewport`) et mettre à jour `docs.html` (`AlgoVizor`).
20. [ ] **Corriger les 4 erreurs ESLint** dans `js/core/CanvasEngine.js` et vérifier zéro erreur console/réseau sur Desktop et Mobile via Playwright avant release V1.
