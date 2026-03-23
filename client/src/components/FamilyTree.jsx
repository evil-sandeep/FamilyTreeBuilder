import React, { useCallback, useMemo, useState, useEffect } from 'react';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import CustomNode from './CustomNode';
import { getLayoutedElements } from '../utils/layout';
import axios from 'axios';
import { Download, Save, Share } from 'lucide-react';
import { toPng } from 'html-to-image';

const nodeTypes = {
  custom: CustomNode,
};

const initialNodes = [
  {
    id: 'root',
    type: 'custom',
    data: { id: 'root', name: 'Root Person', gender: 'other', onAddNode: () => {} },
    position: { x: 0, y: 0 },
  },
];

const FamilyTree = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [treeName, setTreeName] = useState('New Family Tree');

  const onAddNode = useCallback((sourceId, type) => {
    const newNodeId = `node-${Date.now()}`;
    const newNode = {
      id: newNodeId,
      type: 'custom',
      data: { id: newNodeId, name: 'New Person', gender: 'other', onAddNode: () => {} },
      position: { x: 0, y: 0 },
    };

    let newEdge;
    if (type === 'child') {
      newEdge = {
        id: `edge-${sourceId}-${newNodeId}`,
        source: sourceId,
        target: newNodeId,
        type: 'smoothstep',
        markerEnd: { type: MarkerType.ArrowClosed },
      };
    } else if (type === 'parent') {
      newEdge = {
        id: `edge-${newNodeId}-${sourceId}`,
        source: newNodeId,
        target: sourceId,
        type: 'smoothstep',
        markerEnd: { type: MarkerType.ArrowClosed },
      };
    } else if (type === 'spouse') {
      newEdge = {
        id: `edge-${sourceId}-${newNodeId}`,
        source: sourceId,
        target: newNodeId,
        sourceHandle: 'spouse-right',
        targetHandle: 'spouse-left',
        type: 'straight',
        style: { strokeDasharray: '5,5' },
      };
    }

    setNodes((nds) => {
      const updatedNodes = nds.concat({
        ...newNode,
        data: { ...newNode.data, onAddNode }
      });
      return updatedNodes;
    });
    
    if (newEdge) {
      setEdges((eds) => addEdge(newEdge, eds));
    }

    // Trigger auto-layout after state updates
    setTimeout(() => {
      onLayout();
    }, 0);
  }, [setNodes, setEdges, onLayout]);

  // Initial setup for root node's callback
  useEffect(() => {
    const rootNode = {
      ...initialNodes[0],
      data: { ...initialNodes[0].data, onAddNode }
    };
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements([rootNode], []);
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, []);

  // Auto-layout whenever nodes or edges change in a way that needs layout
  useEffect(() => {
    if (nodes.length > 1) {
       // Only layout if we added a new node (just a simple check)
       // Detailed layout logic could go here or be triggered manually
    }
  }, [nodes.length]);

  const onLayout = useCallback(() => {
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(nodes, edges);
    setNodes([...layoutedNodes]);
    setEdges([...layoutedEdges]);
  }, [nodes, edges]);

  const onSave = async () => {
    try {
      const response = await axios.post('http://localhost:5000/api/trees/save', {
        name: treeName,
        nodes,
        edges,
      });
      alert('Tree saved successfully!');
    } catch (error) {
      console.error('Error saving tree:', error);
      alert('Failed to save tree.');
    }
  };

  const onExport = () => {
    toPng(document.querySelector('.react-flow__viewport'), {
      backgroundColor: '#f8fafc',
    }).then((dataUrl) => {
      const link = document.createElement('a');
      link.download = `${treeName}.png`;
      link.href = dataUrl;
      link.click();
    });
  };

  return (
    <div className="family-tree-container">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background color="#cbd5e1" variant="dots" />
        <Controls />
        
        <div className="absolute bottom-5 left-5 z-10 flex gap-3 bg-white p-3 rounded-xl shadow-lg border border-slate-100">
          <button 
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors shadow-sm"
            onClick={onLayout}
          >
            Auto Layout
          </button>
          <button 
            className="px-4 py-2 bg-slate-800 text-white rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-slate-900 transition-colors shadow-sm"
            onClick={onSave}
          >
            <Save size={16} /> Save
          </button>
          <button 
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-slate-200 transition-colors border border-slate-200"
            onClick={onExport}
          >
            <Download size={16} /> Export
          </button>
        </div>
      </ReactFlow>
    </div>
  );
};

export default () => (
  <ReactFlowProvider>
    <FamilyTree />
  </ReactFlowProvider>
);
