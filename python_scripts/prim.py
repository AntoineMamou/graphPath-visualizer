import math


def prim_mst(start_node=None):
    existing_nodes = get_all_nodes()
    if not existing_nodes:
        print("Graph is empty. Add nodes first.")
        return

    if start_node is None or str(start_node) not in existing_nodes:
        start_node = "1" if "1" in existing_nodes else existing_nodes[0]
    else:
        start_node = str(start_node)

    visited = {start_node}
    mst_weight = 0
    mst_edges = []

    color_node(
        start_node,
        "#2ecc71",
        f"Start Prim's MST from node {start_node}.",
    )

    while True:
        min_edge = None
        min_weight = math.inf

        for u in sorted(visited):
            select(u)
            for v in neighbors(u):
                v_str = str(v)
                if v_str not in visited:
                    w = weight(u, v_str)
                    if w < min_weight:
                        min_weight = w
                        min_edge = (u, v_str)

        if not min_edge:
            break

        u, v = min_edge
        visited.add(v)
        mst_weight += min_weight
        mst_edges.append((u, v, min_weight))

        color_edge(
            u,
            v,
            "#34d399",
            f"Added edge {u} - {v} (weight {min_weight}) to MST.",
        )
        color_node(v, "#34d399", f"Node {v} joined the MST (total weight: {mst_weight}).")

    if len(visited) < len(existing_nodes):
        print(
            f"Graph is disconnected: MST covers {len(visited)}/{len(existing_nodes)} nodes (weight: {mst_weight})."
        )
    else:
        print(f"Total MST weight (Prim): {mst_weight}, edges: {mst_edges}")


prim_mst()
