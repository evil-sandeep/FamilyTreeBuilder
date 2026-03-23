import dagre from 'dagre';

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

export const getLayoutedElements = (nodes, edges, direction = 'TB') => {
  const isHorizontal = direction === 'LR';
  const nodeWidth = 200; 
  const nodeHeight = 200;

  // Create a fresh graph EVERY run to avoid node pollution
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setGraph({ 
    rankdir: direction,
    nodesep: 120, // Increased horizontal breathing room
    ranksep: 150, // Increased vertical level spacing
    ranker: 'network-simplex', 
  });
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    // If it's a spouse connection, keep them in the same rank (Y-axis)
    const isSpouse = edge.id?.includes('spouse') || edge.sourceHandle?.includes('spouse');
    dagreGraph.setEdge(edge.source, edge.target, {
      minlen: isSpouse ? 0 : 1, // minlen 0 puts them on the same 'row'
    });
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
