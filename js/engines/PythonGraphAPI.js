export const PYTHON_GRAPH_API = `
import json
import sys

class GraphAPI:
    def __init__(self, edges, nodes):
        self.edges = edges.to_py() if hasattr(edges, 'to_py') else edges
        self.nodes = nodes.to_py() if hasattr(nodes, 'to_py') else nodes
        self.history = []

    def _serialize_val(self, val, depth=0):
        try:
            if val is None or isinstance(val, (bool, int, str)):
                return val
            if isinstance(val, float):
                if val == float('inf'):
                    return "∞"
                if val == float('-inf'):
                    return "-∞"
                return round(val, 2)
            if depth >= 2:
                return str(val)
            if isinstance(val, (list, tuple)):
                return [self._serialize_val(x, depth + 1) for x in val[:24]]
            if isinstance(val, set):
                items = [self._serialize_val(x, depth + 1) for x in val]
                return sorted(items, key=lambda x: str(x))[:24]
            if isinstance(val, dict):
                out = {}
                for idx, (k, v) in enumerate(val.items()):
                    if idx >= 24:
                        break
                    out[str(k)] = self._serialize_val(v, depth + 1)
                return out
        except Exception:
            pass
        return None

    def _capture_memory(self):
        try:
            wrapper_names = {"_capture_memory", "visit", "color_node", "color_edge", "draw_path", "select"}
            frame = sys._getframe(2)
            while frame and frame.f_code.co_name in wrapper_names:
                frame = frame.f_back
            if not frame:
                return {}

            tracked_keys = (
                "queue", "stack", "distances", "dist", "pq",
                "mst_weight", "mst_edges", "visited", "order",
                "result", "bridges", "sccs", "components", "colors", "indegree"
            )
            mem = {}
            for key in tracked_keys:
                if key in frame.f_locals:
                    serialized = self._serialize_val(frame.f_locals[key])
                    if serialized is not None:
                        mem[key] = serialized

            # Walk enclosing frames to build call_stack for recursive DFS-style helpers
            # and inherit outer variables like visited when inside a closure
            fn_name = frame.f_code.co_name
            call_stack = []
            cursor = frame
            steps = 0
            while cursor and steps < 20:
                if cursor.f_code.co_name == fn_name and fn_name not in ("<module>", "bfs", "dijkstra_shortest_path", "bellman_ford", "kruskal", "prim_mst"):
                    for node_key in ("current", "node", "u"):
                        if node_key in cursor.f_locals and isinstance(cursor.f_locals[node_key], (str, int)):
                            call_stack.append(str(cursor.f_locals[node_key]))
                            break
                if cursor is not frame:
                    for key in ("visited", "distances", "mst_weight", "mst_edges", "queue", "stack", "order", "bridges"):
                        if key not in mem and key in cursor.f_locals:
                            serialized = self._serialize_val(cursor.f_locals[key])
                            if serialized is not None:
                                mem[key] = serialized
                cursor = cursor.f_back
                steps += 1

            if len(call_stack) > 0 and "stack" not in mem and "queue" not in mem:
                call_stack.reverse()
                mem["call_stack"] = call_stack

            return mem
        except Exception:
            return {}

    def visit(self, node, message=None):
        step = {"id": str(node), "action": "visit", "variables": self._capture_memory()}
        if message: step["message"] = str(message)
        self.history.append(step)
    
    def get_all_nodes(self):
        return self.nodes
    
    def color_node(self, node, color, message=None):
        step = {
            "id": str(node), 
            "action": "color_node", 
            "color": color, 
            "variables": self._capture_memory()
        }
        if message: 
            step["message"] = str(message)
        self.history.append(step)

    def color_edge(self, u, v, color, message=None):
        step = {
            "id": str(u), 
            "target": str(v), 
            "action": "color_edge", 
            "color": color, 
            "variables": self._capture_memory()
        }
        if message: 
            step["message"] = str(message)
        self.history.append(step)

    def draw_path(self, path, color):
        self.history.append({
            "path": [str(p) for p in path], 
            "action": "draw_path", 
            "color": color, 
            "variables": self._capture_memory()
        })

    def select(self, node):
        step = {"id": str(node), "action": "select", "variables": self._capture_memory()}
        self.history.append(step)

    def neighbors(self, node):
        return self.edges.get(str(node), [])

    def weight(self, node_a, node_b):
        neighbors_dict = self.edges.get(str(node_a), {})
        return neighbors_dict.get(str(node_b), float('inf'))

# GRAPH_EDGES et GRAPH_NODES seront injectés dynamiquement avant ce script
_api = GraphAPI(GRAPH_EDGES, GRAPH_NODES)

def visit(node, msg=None): _api.visit(node, msg)
def color_node(node, color, msg=None): _api.color_node(node, color, msg)
def color_edge(u, v, color, msg=None): _api.color_edge(u, v, color, msg)
def draw_path(path, color="#e74c3c"): _api.draw_path(path, color)
def select(node): _api.select(node)
def neighbors(node): return _api.neighbors(node)
def weight(a, b): return _api.weight(a, b)
def get_all_nodes(): return _api.get_all_nodes()
`;
