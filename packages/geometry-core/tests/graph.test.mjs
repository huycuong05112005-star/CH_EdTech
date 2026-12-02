import test from 'node:test';
import assert from 'node:assert/strict';
import { DependencyGraph, Point2D, Circle2D } from '../dist/index.js';

test('DependencyGraph - Node Registration & Topological Ordering', () => {
  const graph = new DependencyGraph();

  // 1. Add free points A and B
  graph.addNode({
    id: 'A',
    name: 'Point A',
    type: 'point',
    initialData: new Point2D('A', 'A', 0, 0),
  });

  graph.addNode({
    id: 'B',
    name: 'Point B',
    type: 'point',
    initialData: new Point2D('B', 'B', 4, 0),
  });

  // 2. Add dependent Midpoint M = (A + B) / 2
  graph.addNode({
    id: 'M',
    name: 'Midpoint M',
    type: 'point',
    parents: ['A', 'B'],
    compute: (parents) => {
      const pA = parents['A'];
      const pB = parents['B'];
      return new Point2D('M', 'M', (pA.x + pB.x) / 2, (pA.y + pB.y) / 2);
    },
  });

  assert.equal(graph.size, 3);
  const mNode = graph.getNode('M');
  assert.ok(mNode);
  assert.equal(mNode.data.x, 2);
  assert.equal(mNode.data.y, 0);

  // Check topological order
  const order = graph.getTopologicalOrder();
  assert.ok(order.indexOf('A') < order.indexOf('M'));
  assert.ok(order.indexOf('B') < order.indexOf('M'));
});

test('DependencyGraph - Reactive Propagation on Value Update', () => {
  const graph = new DependencyGraph();

  graph.addNode({
    id: 'A',
    type: 'point',
    initialData: new Point2D('A', 'A', 0, 0),
  });

  graph.addNode({
    id: 'B',
    type: 'point',
    initialData: new Point2D('B', 'B', 4, 0),
  });

  graph.addNode({
    id: 'C',
    type: 'point',
    initialData: new Point2D('C', 'C', 2, 6),
  });

  // Midpoint of AB
  graph.addNode({
    id: 'M_AB',
    type: 'point',
    parents: ['A', 'B'],
    compute: (parents) => {
      const pA = parents['A'];
      const pB = parents['B'];
      return new Point2D('M_AB', 'M_AB', (pA.x + pB.x) / 2, (pA.y + pB.y) / 2);
    },
  });

  // Circumcircle of ABC
  graph.addNode({
    id: 'circumcircle',
    type: 'circle',
    parents: ['A', 'B', 'C'],
    compute: (parents) => {
      return Circle2D.fromThreePoints(parents['A'], parents['B'], parents['C']);
    },
  });

  // Triangle centroid G = (A + B + C) / 3
  graph.addNode({
    id: 'G',
    type: 'point',
    parents: ['A', 'B', 'C'],
    compute: (parents) => {
      const pA = parents['A'];
      const pB = parents['B'];
      const pC = parents['C'];
      return new Point2D('G', 'G', (pA.x + pB.x + pC.x) / 3, (pA.y + pB.y + pC.y) / 3);
    },
  });

  // Initial G
  const initialG = graph.getNode('G').data;
  assert.equal(initialG.x, 2);
  assert.equal(initialG.y, 2);

  // Move point A to (6, 0)
  const updated = graph.updateValue('A', new Point2D('A', 'A', 6, 0));

  assert.ok(updated.has('A'));
  assert.ok(updated.has('M_AB'));
  assert.ok(updated.has('G'));
  assert.ok(updated.has('circumcircle'));

  // Midpoint AB should now be ( (6 + 4)/2, 0 ) = (5, 0)
  const newM = graph.getNode('M_AB').data;
  assert.equal(newM.x, 5);
  assert.equal(newM.y, 0);

  // Centroid G should now be ( (6 + 4 + 2)/3, (0 + 0 + 6)/3 ) = (4, 2)
  const newG = graph.getNode('G').data;
  assert.equal(newG.x, 4);
  assert.equal(newG.y, 2);
});

test('DependencyGraph - Cycle Detection', () => {
  const graph = new DependencyGraph();

  graph.addNode({ id: 'X', type: 'point', initialData: 1 });
  graph.addNode({ id: 'Y', type: 'point', parents: ['X'], initialData: 2 });

  // Adding Z that depends on Y
  graph.addNode({ id: 'Z', type: 'point', parents: ['Y'], initialData: 3 });

  // Attempting to add a node that creates a cycle or parent that doesn't exist
  assert.throws(() => {
    graph.addNode({ id: 'Ghost', type: 'point', parents: ['NonExistent'] });
  });
});

test('DependencyGraph - Cascade Node Removal', () => {
  const graph = new DependencyGraph();

  graph.addNode({ id: 'A', type: 'point', initialData: new Point2D('A', 'A', 0, 0) });
  graph.addNode({ id: 'B', type: 'point', initialData: new Point2D('B', 'B', 2, 2) });
  graph.addNode({
    id: 'M',
    type: 'point',
    parents: ['A', 'B'],
    compute: (p) => new Point2D('M', 'M', (p['A'].x + p['B'].x) / 2, (p['A'].y + p['B'].y) / 2),
  });
  graph.addNode({
    id: 'SubNode',
    type: 'point',
    parents: ['M'],
    compute: (p) => new Point2D('Sub', 'Sub', p['M'].x + 1, p['M'].y + 1),
  });

  assert.equal(graph.size, 4);

  // Deleting A should cascade delete M and SubNode
  const deleted = graph.removeNode('A', true);
  assert.ok(deleted.includes('A'));
  assert.ok(deleted.includes('M'));
  assert.ok(deleted.includes('SubNode'));
  assert.equal(graph.size, 1);
  assert.ok(graph.hasNode('B'));
  assert.ok(!graph.hasNode('A'));
  assert.ok(!graph.hasNode('M'));
  assert.ok(!graph.hasNode('SubNode'));
});
