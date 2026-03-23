import dagre from 'dagre';

export const getLayoutedElements = (nodes, edges, direction = 'TB') => {
  const isHorizontal = direction === 'LR';
  const nodeWidth = 200; 
  const nodeHeight = 200;

  // Create a fresh graph EVERY run to avoid node pollution
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setGraph({ 
    rankdir: direction,
    nodesep: 140, // Increased for perfect visual separation
    ranksep: 160, 
    ranker: 'network-simplex', 
  });
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  // Track existing node IDs to validate edges
  const existingNodeIds = new Set(nodes.map(n => n.id));

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    // ONLY add edges to Dagre if both nodes exist to prevent layout scattering
    if (existingNodeIds.has(edge.source) && existingNodeIds.has(edge.target)) {
      const isSpouse = edge.id?.includes('spouse') || edge.sourceHandle?.includes('spouse');
      dagreGraph.setEdge(edge.source, edge.target, {
        minlen: isSpouse ? 0 : 1, // Fixes spouse horizontal alignment
      });
    }
  });

  dagre.layout(dagreGraph);

  nodes.forEach((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    
    // Fixed offsets for layout
    node.targetPosition = isHorizontal ? 'left' : 'top';
    node.sourcePosition = isHorizontal ? 'right' : 'bottom';

    node.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    };
  });

  // Second pass: Final spouse alignment for visual balance
  edges.forEach((edge) => {
    const isSpouse = edge.id?.includes('spouse') || edge.sourceHandle?.includes('spouse');
    if (isSpouse) {
      const sourceNode = nodes.find(n => n.id === edge.source);
      const targetNode = nodes.find(n => n.id === edge.target);
      if (sourceNode && targetNode) {
        // Force exact same Y level
        targetNode.position.y = sourceNode.position.y;
        // Optionally nudge X if dagre's nodesep isn't showing them close enough
        // but typically dagre handles the horizontal order well.
      }
    }
  });

  return { nodes, edges };
};
