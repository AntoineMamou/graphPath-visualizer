def find_bridges():
    nodes = get_all_nodes()
    if not nodes:
        print("Graph is empty. Add nodes first.")
        return

    disc = {}
    low = {}
    timer = [0]
    bridges = []

    def dfs(u, parent):
        disc[u] = low[u] = timer[0]
        timer[0] += 1
        select(u)
        visit(u, f"Visit {u}: disc={disc[u]}, low={low[u]}.")

        for v in neighbors(u):
            v_str = str(v)
            if v_str == parent:
                continue

            if v_str not in disc:
                color_edge(u, v_str, "#3b82f6", f"Tree edge {u} - {v_str}.")
                dfs(v_str, u)
                low[u] = min(low[u], low[v_str])

                if low[v_str] > disc[u]:
                    bridges.append((u, v_str))
                    color_edge(
                        u,
                        v_str,
                        "#ef4444",
                        f"Bridge found: {u} - {v_str} (low[{v_str}]={low[v_str]} > disc[{u}]={disc[u]})!",
                    )
                    color_node(u, "#f97316")
                    color_node(v_str, "#f97316")
            else:
                low[u] = min(low[u], disc[v_str])
                color_edge(
                    u,
                    v_str,
                    "#fbbf24",
                    f"Back-edge {u} - {v_str}: low[{u}] updated to {low[u]}.",
                )

    for n in nodes:
        if n not in disc:
            dfs(n, None)

    if bridges:
        summary = ", ".join(f"{u}-{v}" for u, v in bridges)
        visit(bridges[0][0], f"Found {len(bridges)} bridge(s): {summary}.")
        print(f"Bridges found (Tarjan): {summary}")
    else:
        visit(nodes[0], "No bridges found in this graph.")
        print("No bridges found.")


find_bridges()
