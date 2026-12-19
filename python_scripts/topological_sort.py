def topological_sort():
    nodes = get_all_nodes()
    if not nodes:
        print("Graph is empty. Add nodes first.")
        return

    in_degree = {n: 0 for n in nodes}
    for u in nodes:
        for v in neighbors(u):
            v_str = str(v)
            if v_str in in_degree:
                in_degree[v_str] += 1

    queue = [n for n in nodes if in_degree[n] == 0]
    order = []

    for n in queue:
        color_node(n, "#3b82f6", f"Queue node {n} (in-degree = 0).")

    if not queue:
        for n in nodes:
            color_node(n, "#ef4444")
        visit(nodes[0], "No node with in-degree 0. Graph contains a cycle (not a DAG).")
        print("Cycle detected: topological sort requires a Directed Acyclic Graph (DAG).")
        return

    while queue:
        u = queue.pop(0)
        select(u)
        order.append(u)
        color_node(
            u,
            "#34d399",
            f"Output node {u} (position {len(order)}/{len(nodes)}).",
        )

        for v in neighbors(u):
            v_str = str(v)
            if v_str not in in_degree:
                continue
            in_degree[v_str] -= 1
            color_edge(
                u,
                v_str,
                "#6366f1",
                f"Removed edge {u} -> {v_str}. in-degree[{v_str}] = {in_degree[v_str]}.",
            )
            if in_degree[v_str] == 0:
                queue.append(v_str)
                color_node(v_str, "#3b82f6", f"Node {v_str} is now ready (in-degree = 0).")

    if len(order) < len(nodes):
        remaining = [n for n in nodes if n not in order]
        for n in remaining:
            color_node(n, "#ef4444")
        visit(
            remaining[0],
            f"Cycle detected! Could not sort remaining nodes: {', '.join(remaining)}.",
        )
        print(f"Cycle detected! Partial order: {order}, stuck nodes: {remaining}")
    else:
        order_str = " -> ".join(order)
        visit(order[-1], f"Topological order: {order_str}")
        print(f"Topological order (Kahn): {order_str}")


topological_sort()
