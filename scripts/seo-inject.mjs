// One-shot SEO injector (run with: node scripts/seo-inject.mjs)
import { readFileSync, writeFileSync } from "node:fs";

const SITE = "https://algovizor.com";
const OG = `${SITE}/assets/og-preview.png`;
const DATE = "2026-12-18";

const THEORY = {
  array: ["Arrays & Sorting Algorithms Explained", "Learn how arrays work and compare sorting strategies with complexity analysis, then watch them run step by step.", "datastructures"],
  bfs: ["Breadth-First Search (BFS) Explained", "Understand Breadth-First Search: queue-based graph traversal, Python code, O(V+E) complexity and an interactive step-by-step visualization.", "graphs"],
  bipartite: ["Bipartite Graph Check Explained", "Learn how to test whether a graph is bipartite using 2-coloring with BFS or DFS, with code and a live visualization.", "graphs"],
  bst: ["Binary Search Tree (BST) Explained", "Binary Search Tree guide: insert, search, delete and traversals (in-order, pre-order, post-order, BFS) with complexity and animations.", "datastructures"],
  "bubble-sort": ["Bubble Sort Explained", "How Bubble Sort works, its O(n²) complexity, Python code and a step-by-step animated visualization.", "datastructures"],
  connected_components: ["Connected Components Explained", "Find the connected components of an undirected graph with DFS or BFS. Algorithm, code, complexity and visualization.", "graphs"],
  cycle_detection: ["Cycle Detection in Graphs Explained", "Detect cycles in directed and undirected graphs using DFS. Algorithm walkthrough, code and interactive visualization.", "graphs"],
  dfs: ["Depth-First Search (DFS) Explained", "Depth-First Search guide: recursive and stack-based traversal, Python code, O(V+E) complexity and a step-by-step visualizer.", "graphs"],
  dijkstra: ["Dijkstra's Algorithm Explained", "Learn Dijkstra's shortest path algorithm with a priority queue, Python code, complexity analysis and an interactive visualization.", "graphs"],
  greedy_coloring: ["Greedy Graph Coloring Explained", "How greedy graph coloring assigns the smallest available color to each vertex, with code and a live visualization.", "graphs"],
  heap: ["Binary Heap (Min/Max Heap) Explained", "Binary heap guide: insert, extract, sift up and sift down, array representation and O(log n) complexity, with animations.", "datastructures"],
  huffman: ["Huffman Coding Explained", "Understand Huffman coding: frequency table, priority queue, tree construction and prefix codes, with a step-by-step visualizer.", "compression"],
  "insertion-sort": ["Insertion Sort Explained", "How Insertion Sort works, when it is fast, its O(n²) worst case, Python code and an animated step-by-step visualization.", "datastructures"],
  kosaraju: ["Kosaraju's Algorithm Explained", "Find strongly connected components with Kosaraju's two-pass DFS algorithm. Walkthrough, code, complexity and visualization.", "graphs"],
  kruskal: ["Kruskal's Algorithm Explained", "Build a minimum spanning tree with Kruskal's algorithm and Union-Find. Code, O(E log E) complexity and live visualization.", "graphs"],
  linkedlist: ["Linked Lists Explained", "Singly and doubly linked lists: nodes, pointers, insertion and deletion, complexity and an animated visualization.", "datastructures"],
  "merge-sort": ["Merge Sort Explained", "Merge Sort divide and conquer guide: algorithm, O(n log n) complexity, Python code and visual walkthrough.", "datastructures"],
  "quick-sort": ["Quick Sort Explained", "Quick Sort guide: pivot selection, partitioning, average O(n log n) and worst case O(n²), with code and visualization.", "datastructures"],
  bellman_ford: ["Bellman-Ford Algorithm Explained", "Learn Bellman-Ford shortest paths with negative edge weights and cycle detection. Python code, O(V·E) complexity and live visualization.", "graphs"],
  prim: ["Prim's Algorithm (MST) Explained", "Build a Minimum Spanning Tree with Prim's greedy cut algorithm. Python code, O(E log V) complexity and interactive visualization.", "graphs"],
  topological_sort: ["Topological Sort (Kahn's Algorithm) Explained", "Order vertices in a Directed Acyclic Graph with Kahn's algorithm and detect cycles. Python code, O(V+E) complexity and visualization.", "graphs"],
  bridges: ["Tarjan's Bridges Algorithm Explained", "Find cut-edges (bridges) in an undirected graph in a single DFS pass using discovery and low-link values. Python code and visualization.", "graphs"],
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function metaBlock({ title, desc, url, type = "website" }) {
  return `    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="${type}" />
    <meta property="og:site_name" content="AlgoVizor" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${OG}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="${OG}" />
`;
}

function jsonLd(obj) {
  return `    <script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n    </script>\n`;
}

/** Remove previous SEO tags then inject new head block + title just after <title>. */
function patchHead(html, { title, block }) {
  html = html
    .replace(/\s*<meta\s+name="description"[\s\S]*?\/>/g, "")
    .replace(/\s*<meta\s+(?:property|name)="(?:og|twitter):[^"]*"[\s\S]*?\/>/g, "")
    .replace(/\s*<link rel="canonical"[^>]*>/g, "")
    .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
  return html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>\n${block}`);
}

// ---- Theory pages ----
const CTA_LABEL = { graphs: "Graphs Studio", datastructures: "Data Structures Studio", compression: "Compression Studio" };

for (const [slug, [name, desc, mode]] of Object.entries(THEORY)) {
  const file = `theory/${slug}.html`;
  const url = `${SITE}/theory/${slug}.html`;
  const title = `${name} | AlgoVizor`;
  let html = readFileSync(file, "utf8");

  const block =
    metaBlock({ title, desc, url, type: "article" }) +
    jsonLd({
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: name,
      description: desc,
      url,
      image: OG,
      inLanguage: "en",
      dateModified: DATE,
      isPartOf: { "@type": "WebSite", name: "AlgoVizor", url: SITE },
      publisher: { "@type": "Organization", name: "AlgoVizor", url: SITE },
    });
  html = patchHead(html, { title, block });

  html = html.replace(/\s*<p class="try-in-visualizer"[\s\S]*?<\/p>/, "");
  const cta = `
      <p class="try-in-visualizer" style="margin: 6px 0 18px">
        <a href="../app.html?mode=${mode}&example=${slug}" style="display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:10px;background:#6366f1;color:#fff;font-weight:800;font-size:0.9rem;text-decoration:none">
          <i class="fa-solid fa-play"></i> Try it in the ${CTA_LABEL[mode]}
        </a>
      </p>`;
  html = html.replace(/(<h1[^>]*>[\s\S]*?<\/h1>)/, `$1${cta}`);
  writeFileSync(file, html);
}

// ---- Root pages ----
const ROOT = {
  "index.html": {
    title: "AlgoVizor | Algorithm & Data Structure Visualizer",
    desc: "Free interactive visualizer for graph algorithms, automata, AI (Minimax, K-Means, K-NN), data structures and Huffman compression. Run Python in your browser and export animations.",
    url: `${SITE}/`,
    extra: jsonLd({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "AlgoVizor",
      url: SITE,
      description: "Interactive visualizer for algorithms, graphs, automata and data structures with in-browser Python.",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Any (web browser)",
      browserRequirements: "Requires JavaScript",
      inLanguage: "en",
      image: OG,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    }),
  },
  "app.html": {
    title: "AlgoVizor App | Graph, AI, Data Structure & Automata Visualizer",
    desc: "Open the AlgoVizor studio: build graphs, run Python algorithms, explore Minimax, K-Means, K-NN, BST, heaps, sorting, finite automata and Huffman coding step by step.",
    url: `${SITE}/app.html`,
  },
  "learn.html": {
    title: "Algorithm & Data Structure Theory Library | AlgoVizor",
    desc: "Browse concise guides with code and complexity for BFS, DFS, Dijkstra, Kruskal, Kosaraju, BST, heaps, sorting algorithms, linked lists and Huffman coding.",
    url: `${SITE}/learn.html`,
  },
  "docs.html": {
    title: "Python Scripting API Documentation | AlgoVizor",
    desc: "Reference for the AlgoVizor Python API: read graph structure, color nodes and edges, and animate your own graph algorithms step by step in the browser.",
    url: `${SITE}/docs.html`,
  },
};

for (const [file, { title, desc, url, extra = "" }] of Object.entries(ROOT)) {
  let html = readFileSync(file, "utf8");
  html = patchHead(html, { title, block: metaBlock({ title, desc, url }) + extra });
  writeFileSync(file, html);
}

// ---- Sitemap ----
const urls = [
  ["/", "1.00"],
  ["/app.html", "0.95"],
  ["/learn.html", "0.85"],
  ["/docs.html", "0.70"],
  ...Object.keys(THEORY).map((s) => [`/theory/${s}.html`, "0.75"]),
];
writeFileSync(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(([p, pr]) => `  <url>\n    <loc>${SITE}${p}</loc>\n    <lastmod>${DATE}</lastmod>\n    <priority>${pr}</priority>\n  </url>`).join("\n") +
    `\n</urlset>\n`
);
console.log("SEO injection done:", Object.keys(THEORY).length, "theory pages,", Object.keys(ROOT).length, "root pages");
