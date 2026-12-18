// =========================================
// automata/GraphLayout.js
// Utilitaire de placement automatique des nœuds (Layout BFS)
// =========================================

export class GraphLayout {
  /**
   * Repositionne les nœuds de gauche à droite à partir de l'état initial.
   * @param {Array} nodes - Tableau d'objets Node {id, x, y, isInitial, ...}
   * @param {Array} edges - Tableau d'objets Edge {from, to, label, ...}
   * @param {Object} options - Configuration du placement (espacement, origine)
   */
  static applyLayout(nodes, edges, options = {}) {
    if (!nodes || nodes.length === 0) return { nodes, edges };

    const config = {
      startX: options.startX || 100,
      startY: options.startY || 250,
      stepX: options.stepX || 140,
      stepY: options.stepY || 80,
      ...options,
    };

    // 1. Trouver le point de départ (état initial ou 1er nœud)
    let initial = nodes.find((n) => n.isInitial) || nodes[0];

    let queue = [initial.id];
    let visited = new Set([initial.id]);
    let depths = { [initial.id]: 0 };

    // 2. Parcours BFS pour assigner une colonne (profondeur) à chaque nœud
    while (queue.length > 0) {
      let curr = queue.shift();
      let outgoing = edges.filter((e) => e.from === curr);

      outgoing.forEach((e) => {
        if (!visited.has(e.to)) {
          visited.add(e.to);
          depths[e.to] = depths[curr] + 1;
          queue.push(e.to);
        }
      });
    }

    // Pour les nœuds isolés non atteints par le BFS
    nodes.forEach((n) => {
      if (depths[n.id] === undefined) {
        depths[n.id] = 0;
      }
    });

    // 3. Regrouper les nœuds par colonne (profondeur)
    let byDepth = {};
    nodes.forEach((n) => {
      let d = depths[n.id];
      if (!byDepth[d]) byDepth[d] = [];
      byDepth[d].push(n);
    });

    // 4. Calculer les nouvelles coordonnées (x, y)
    Object.keys(byDepth).forEach((d) => {
      let levelNodes = byDepth[d];
      levelNodes.forEach((n, idx) => {
        n.x = config.startX + parseInt(d) * config.stepX;

        // Centrage vertical des nœuds de la même colonne
        let offset = (idx - (levelNodes.length - 1) / 2) * config.stepY;
        n.y = config.startY + offset;
      });
    });

    return { nodes, edges };
  }

  /**
   * Force-directed 2D layout for general graphs.
   * Spreads nodes evenly and repels non-incident nodes away from edge segments.
   */
  static applyForceLayout(nodes, edges, options = {}) {
    if (!nodes || nodes.length === 0) return { nodes, edges };

    const width = options.width || 800;
    const height = options.height || 600;
    const padding = options.padding || 75;
    const cx = width / 2;
    const cy = height / 2;

    if (nodes.length === 1) {
      nodes[0].x = cx;
      nodes[0].y = cy;
      return { nodes, edges };
    }

    if (nodes.length === 2) {
      nodes[0].x = cx - 110;
      nodes[0].y = cy;
      nodes[1].x = cx + 110;
      nodes[1].y = cy;
      return { nodes, edges };
    }

    const usableW = Math.max(240, width - padding * 2);
    const usableH = Math.max(200, height - padding * 2);
    const count = nodes.length;

    // Deterministic circular initialization prevents collinear degenerate starts
    const initRadius = Math.min(usableW, usableH) * 0.36;
    const pos = nodes.map((_, i) => {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2;
      return {
        x: cx + initRadius * Math.cos(angle),
        y: cy + initRadius * Math.sin(angle),
      };
    });

    const idToIndex = new Map();
    nodes.forEach((n, i) => idToIndex.set(n.id, i));

    // Deduplicate undirected edge pairs for balanced spring forces
    const uniqueEdges = [];
    const seenPairs = new Set();
    (edges || []).forEach((e) => {
      const u = idToIndex.get(e.from);
      const v = idToIndex.get(e.to);
      if (u === undefined || v === undefined || u === v) return;
      const key = u < v ? `${u}:${v}` : `${v}:${u}`;
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        uniqueEdges.push([u, v]);
      }
    });

    const idealDist = Math.min(185, Math.max(120, Math.sqrt((usableW * usableH) / count) * 0.72));
    const iterations = 240;
    const startTemp = Math.min(usableW, usableH) * 0.16;
    const minEdgeClearance = 62;

    for (let iter = 0; iter < iterations; iter++) {
      const temp = startTemp * (1 - iter / iterations);
      const disp = Array.from({ length: count }, () => ({ x: 0, y: 0 }));

      // 1. Pairwise node repulsion
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          let dx = pos[i].x - pos[j].x;
          let dy = pos[i].y - pos[j].y;
          let dist = Math.hypot(dx, dy);
          if (dist < 0.01) {
            dx = ((i + 1) % 3) - 1 || 0.5;
            dy = ((j + 1) % 3) - 1 || -0.5;
            dist = Math.hypot(dx, dy);
          }
          const force = (idealDist * idealDist) / dist;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          disp[i].x += fx;
          disp[i].y += fy;
          disp[j].x -= fx;
          disp[j].y -= fy;
        }
      }

      // 2. Edge spring attraction
      for (const [u, v] of uniqueEdges) {
        const dx = pos[v].x - pos[u].x;
        const dy = pos[v].y - pos[u].y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const force = (dist * dist) / idealDist;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        disp[u].x += fx;
        disp[u].y += fy;
        disp[v].x -= fx;
        disp[v].y -= fy;
      }

      // 3. Node-to-edge-segment repulsion to prevent nodes sitting on edges
      for (const [u, v] of uniqueEdges) {
        const abx = pos[v].x - pos[u].x;
        const aby = pos[v].y - pos[u].y;
        const lenSq = abx * abx + aby * aby;
        if (lenSq < 1) continue;

        for (let w = 0; w < count; w++) {
          if (w === u || w === v) continue;
          const t = ((pos[w].x - pos[u].x) * abx + (pos[w].y - pos[u].y) * aby) / lenSq;
          if (t <= 0.05 || t >= 0.95) continue;

          const closestX = pos[u].x + t * abx;
          const closestY = pos[u].y + t * aby;
          let nx = pos[w].x - closestX;
          let ny = pos[w].y - closestY;
          let dist = Math.hypot(nx, ny);

          if (dist < minEdgeClearance) {
            if (dist < 0.5) {
              const segLen = Math.sqrt(lenSq);
              const sign = w % 2 === 0 ? 1 : -1;
              nx = (-aby / segLen) * sign;
              ny = (abx / segLen) * sign;
              dist = 1;
            } else {
              nx /= dist;
              ny /= dist;
            }
            const push = ((minEdgeClearance - dist) / minEdgeClearance) * idealDist * 0.55;
            disp[w].x += nx * push;
            disp[w].y += ny * push;
            disp[u].x -= nx * push * 0.2;
            disp[u].y -= ny * push * 0.2;
            disp[v].x -= nx * push * 0.2;
            disp[v].y -= ny * push * 0.2;
          }
        }
      }

      // 4. Gentle centering gravity so disconnected components stay in view
      for (let i = 0; i < count; i++) {
        disp[i].x += (cx - pos[i].x) * 0.05;
        disp[i].y += (cy - pos[i].y) * 0.05;

        const dLen = Math.hypot(disp[i].x, disp[i].y);
        if (dLen > 0) {
          const step = Math.min(dLen, temp);
          pos[i].x += (disp[i].x / dLen) * step;
          pos[i].y += (disp[i].y / dLen) * step;
        }
      }
    }

    // Center & fit comfortably inside the canvas viewport
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pos) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const scale = Math.min(1.15, usableW / spanX, usableH / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    nodes.forEach((n, i) => {
      n.x = Math.round(cx + (pos[i].x - midX) * scale);
      n.y = Math.round(cy + (pos[i].y - midY) * scale);
    });

    return { nodes, edges };
  }
}
