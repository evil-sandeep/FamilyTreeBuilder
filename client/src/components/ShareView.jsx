import React, { useEffect, useState, useMemo } from 'react';
import ReactFlow, { Background, Controls, useNodesState, useEdgesState, ReactFlowProvider } from 'reactflow';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import CustomNode from './CustomNode';
import 'reactflow/dist/style.css';

const ShareView = () => {
  const nodeTypes = useMemo(() => ({
    custom: (props) => <CustomNode {...props} data={{...props.data, readOnly: true}} />,
  }), []);

  const { id } = useParams();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [treeName, setTreeName] = useState('');

  useEffect(() => {
    const loadSharedTree = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/trees/${id}`);
        const tree = res.data;
        setTreeName(tree.name);
        setNodes(tree.nodes);
        setEdges(tree.edges);
      } catch (err) {
        console.error('Error loading shared tree:', err);
        alert('Tree not found or could not be loaded.');
      }
    };
    loadSharedTree();
  }, [id, setNodes, setEdges]);

  return (
    <div className="family-tree-container">
      <div className="absolute top-5 left-5 z-10 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-xl shadow-lg border border-slate-100 font-bold text-slate-800">
        Viewing: {treeName}
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
      >
        <Background color="#334155" variant="dots" gap={20} size={1} />
        <Controls />
      </ReactFlow>
    </div>
  );
};

export default () => (
  <ReactFlowProvider>
    <ShareView />
  </ReactFlowProvider>
);
