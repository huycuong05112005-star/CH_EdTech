/**
 * CH EdTech - Generic Mathematical Dependency Graph (DAG)
 * 
 * Manages reactive evaluation and topological ordering of geometric constructions.
 * When a parent entity (e.g. free point) changes position, all dependent entities
 * (midpoints, perpendicular bisectors, circles, intersections, areas, angles)
 * are selectively marked dirty and recomputed in topological order.
 */

export interface GeometryNodeDefinition<T = any> {
  id: string;
  name?: string;
  type: string;
  parents?: string[];
  compute?: (parentsData: Record<string, any>, currentData?: T) => T;
  initialData?: T;
}

export interface GeometryNode<T = any> {
  id: string;
  name: string;
  type: string;
  parents: string[];
  children: string[];
  isDirty: boolean;
  data: T;
  compute?: (parentsData: Record<string, any>, currentData?: T) => T;
}

export interface SerializedGraphNode {
  id: string;
  name: string;
  type: string;
  parents: string[];
  data: any;
}

export interface SerializedGraph {
  nodes: SerializedGraphNode[];
}

export class DependencyGraph {
  private nodes: Map<string, GeometryNode> = new Map();

  /**
   * Registers a new node in the graph.
   */
  public addNode<T = any>(def: GeometryNodeDefinition<T>): GeometryNode<T> {
    if (this.nodes.has(def.id)) {
      throw new Error(`Node with ID '${def.id}' already exists in DependencyGraph.`);
    }

    const parents = def.parents ? [...def.parents] : [];
    
    // Verify all parent nodes exist
    for (const parentId of parents) {
      if (!this.nodes.has(parentId)) {
        throw new Error(`Parent node '${parentId}' does not exist for node '${def.id}'.`);
      }
    }

    const node: GeometryNode<T> = {
      id: def.id,
      name: def.name || def.id,
      type: def.type,
      parents,
      children: [],
      isDirty: false,
      data: def.initialData as T,
      compute: def.compute,
    };

    this.nodes.set(def.id, node);

    // Register this node as a child in its parents
    for (const parentId of parents) {
      const parentNode = this.nodes.get(parentId)!;
      if (!parentNode.children.includes(def.id)) {
        parentNode.children.push(def.id);
      }
    }

    // Check for cycles
    this.detectCycles();

    // If compute is provided and initialData was not set, compute immediately
    if (def.compute && def.initialData === undefined) {
      this.evaluateNode(node);
    }

    return node;
  }

  /**
   * Retrieves a node by ID.
   */
  public getNode<T = any>(id: string): GeometryNode<T> | undefined {
    return this.nodes.get(id) as GeometryNode<T> | undefined;
  }

  /**
   * Checks if a node exists.
   */
  public hasNode(id: string): boolean {
    return this.nodes.has(id);
  }

  /**
   * Returns all registered nodes.
   */
  public getAllNodes(): GeometryNode[] {
    return Array.from(this.nodes.values());
  }

  /**
   * Removes a node and returns all affected (cascade-deleted or orphaned) node IDs.
   * If cascade is true, all descendants are also deleted.
   */
  public removeNode(id: string, cascade = true): string[] {
    const target = this.nodes.get(id);
    if (!target) return [];

    const deletedIds: string[] = [];

    if (cascade) {
      const descendants = this.getAllDescendants(id);
      // Delete from bottom to top
      for (let i = descendants.length - 1; i >= 0; i--) {
        const descId = descendants[i];
        this.unlinkAndRemoveSingleNode(descId);
        deletedIds.push(descId);
      }
    }

    this.unlinkAndRemoveSingleNode(id);
    deletedIds.push(id);

    return deletedIds;
  }

  private unlinkAndRemoveSingleNode(id: string): void {
    const node = this.nodes.get(id);
    if (!node) return;

    // Remove reference from parents' children lists
    for (const parentId of node.parents) {
      const parent = this.nodes.get(parentId);
      if (parent) {
        parent.children = parent.children.filter((childId) => childId !== id);
      }
    }

    // Remove reference from children's parents lists
    for (const childId of node.children) {
      const child = this.nodes.get(childId);
      if (child) {
        child.parents = child.parents.filter((pId) => pId !== id);
        child.isDirty = true;
      }
    }

    this.nodes.delete(id);
  }

  /**
   * Returns all descendants of a node in breadth-first or topological order.
   */
  public getAllDescendants(id: string): string[] {
    const visited = new Set<string>();
    const queue: string[] = [id];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const node = this.nodes.get(currentId);
      if (!node) continue;

      for (const childId of node.children) {
        if (!visited.has(childId)) {
          visited.add(childId);
          queue.push(childId);
        }
      }
    }

    return Array.from(visited);
  }

  /**
   * Updates a root/free node's data (e.g. moving a free point),
   * marks all dependents dirty, and evaluates them reactively in topological order.
   * Returns a map of node IDs that were recalculated and their new values.
   */
  public updateValue<T = any>(id: string, newData: T): Map<string, any> {
    const node = this.nodes.get(id);
    if (!node) {
      throw new Error(`Node '${id}' not found in graph.`);
    }

    node.data = newData;
    node.isDirty = false;

    // Mark all descendants dirty
    const descendants = this.getAllDescendants(id);
    for (const descId of descendants) {
      const desc = this.nodes.get(descId);
      if (desc) desc.isDirty = true;
    }

    // Recompute dirty nodes in topological order
    const updatedValues = new Map<string, any>();
    updatedValues.set(id, newData);

    const topoOrder = this.getTopologicalOrder();
    for (const nodeId of topoOrder) {
      const current = this.nodes.get(nodeId);
      if (current && current.isDirty) {
        this.evaluateNode(current);
        current.isDirty = false;
        updatedValues.set(nodeId, current.data);
      }
    }

    return updatedValues;
  }

  /**
   * Evaluates a single node from its parents' latest data.
   */
  private evaluateNode(node: GeometryNode): void {
    if (!node.compute) return;

    const parentsData: Record<string, any> = {};
    for (const parentId of node.parents) {
      const parent = this.nodes.get(parentId);
      if (parent) {
        parentsData[parentId] = parent.data;
      }
    }

    try {
      node.data = node.compute(parentsData, node.data);
    } catch (err) {
      console.warn(`Evaluation error on node '${node.id}':`, err);
    }
  }

  /**
   * Returns a topological sort of all nodes in the DAG using Kahn's algorithm.
   */
  public getTopologicalOrder(): string[] {
    const inDegree = new Map<string, number>();
    for (const [id, node] of this.nodes) {
      inDegree.set(id, node.parents.length);
    }

    // Queue of nodes with 0 in-degree (root nodes)
    const queue: string[] = [];
    for (const [id, degree] of inDegree) {
      if (degree === 0) {
        queue.push(id);
      }
    }

    const order: string[] = [];
    while (queue.length > 0) {
      const currentId = queue.shift()!;
      order.push(currentId);

      const node = this.nodes.get(currentId);
      if (!node) continue;

      for (const childId of node.children) {
        const deg = inDegree.get(childId)! - 1;
        inDegree.set(childId, deg);
        if (deg === 0) {
          queue.push(childId);
        }
      }
    }

    if (order.length !== this.nodes.size) {
      throw new Error('Cycle detected in DependencyGraph during topological sort.');
    }

    return order;
  }

  /**
   * Cycle detection helper.
   */
  private detectCycles(): void {
    this.getTopologicalOrder();
  }

  /**
   * Serializes the current graph to a JSON-compatible object.
   */
  public serialize(): SerializedGraph {
    const nodes: SerializedGraphNode[] = [];
    for (const node of this.nodes.values()) {
      nodes.push({
        id: node.id,
        name: node.name,
        type: node.type,
        parents: [...node.parents],
        data: node.data,
      });
    }
    return { nodes };
  }

  /**
   * Clears the graph completely.
   */
  public clear(): void {
    this.nodes.clear();
  }

  /**
   * Returns the count of nodes.
   */
  public get size(): number {
    return this.nodes.size;
  }
}

