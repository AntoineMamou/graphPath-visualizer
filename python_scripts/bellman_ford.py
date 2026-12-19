import math


def bellman_ford(start_node=None, target_node=None):
    existing_nodes = get_all_nodes()
    if not existing_nodes:
        print("Graph is empty. Add nodes first.")
        return

    if start_node is None or str(start_node) not in existing_nodes:
        start_node = "1" if "1" in existing_nodes else existing_nodes[0]
    else:
        start_node = str(start_node)

    if target_node is None or str(target_node) not in existing_nodes:
        target_node = "5" if "5" in existing_nodes else existing_nodes[-1]
    else:
        target_node = str(target_node)

    # Extract all directed edges (undirected edges appear in both directions in adjacency map)
    edges = []
    for u in existing_nodes:
        for v in neighbors(u):
            edges.append((u, str(v), weight(u, v)))

    distances = {n: math.inf for n in existing_nodes}
    previous = {}
    distances[start_node] = 0

    color_node(
        start_node,
        "#2ecc71",
        f"Init: dist[{start_node}] = 0, all other distances = ∞.",
    )

    # Relax all edges V - 1 times
    for i in range(1, len(existing_nodes)):
        updated = False
        for u, v, w in edges:
            if distances[u] == math.inf:
                continue
            new_dist = distances[u] + w
            if new_dist < distances[v]:
                old_str = "∞" if distances[v] == math.inf else str(distances[v])
                distances[v] = new_dist
                previous[v] = u
                updated = True
                color_edge(
                    u,
                    v,
                    "#3498db",
                    f"Pass {i}: relaxed {u} -> {v} (w={w}). dist[{v}]: {old_str} -> {new_dist}.",
                )
                visit(v, f"Updated shortest estimate for {v} to {new_dist}.")
        if not updated:
            visit(start_node, f"Pass {i}: no changes, stopping early.")
            break

    # Final pass to detect negative-weight cycles reachable from start_node
    for u, v, w in edges:
        if distances[u] != math.inf and distances[u] + w < distances[v]:
            color_edge(
                u,
                v,
                "#ef4444",
                f"Negative weight cycle detected via edge {u} -> {v} (w={w})!",
            )
            color_node(u, "#ef4444")
            color_node(v, "#ef4444")
            print(f"Negative weight cycle detected on edge {u} -> {v}!")
            return

    # Reconstruct shortest path from start_node to target_node
    path = []
    curr = target_node
    seen = set()
    while curr in previous and curr not in seen:
        seen.add(curr)
        path.insert(0, curr)
        curr = previous[curr]

    if path or start_node == target_node:
        path.insert(0, start_node)
        path_str = " -> ".join(path)
        draw_path(path, "#34d399")
        visit(
            target_node,
            f"Done! Shortest path: {path_str} (total cost: {distances[target_node]}).",
        )
    else:
        visit(start_node, f"Done! No path exists from {start_node} to {target_node}.")

    formatted = {k: ("inf" if v == math.inf else v) for k, v in distances.items()}
    print(f"Bellman-Ford distances from {start_node}: {formatted}")


bellman_ford()
