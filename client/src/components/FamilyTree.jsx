import React, { useCallback, useMemo, useState, useEffect } from 'react';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  MarkerType,
  getNodesBounds,
  getViewportForBounds,
} from 'reactflow';
import 'reactflow/dist/style.css';
import CustomNode from './CustomNode';
import { getLayoutedElements } from '../utils/layout';
import axios from 'axios';
import { Download, Save, FolderOpen, Star, Share2 } from 'lucide-react';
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
  const [treeId, setTreeId] = useState(null);
  const [isPremium, setIsPremium] = useState(false);
  const [savedTrees, setSavedTrees] = useState([]);
  const [showLoadMenu, setShowLoadMenu] = useState(false);

  const fetchTrees = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/trees');
      setSavedTrees(res.data);
    } catch (e) {
      console.error('Error fetching trees:', e);
    }
  };

  useEffect(() => {
    fetchTrees();
  }, []);

  const onLayout = useCallback(() => {
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(nodes, edges);
    setNodes([...layoutedNodes]);
    setEdges([...layoutedEdges]);
  }, [nodes, edges, setNodes, setEdges]);

  const onAddNode = useCallback((sourceId, type) => {
    if (!isPremium && nodes.length >= 5) {
      alert("Free Limit Reached: You can only add up to 5 family members on the free plan. Please save and upgrade to Premium to unlock unlimited nodes!");
      return;
    }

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
  }, [setNodes, setEdges, onLayout, nodes.length, isPremium]);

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

  const onSave = async () => {
    try {
      const response = await axios.post('http://localhost:5000/api/trees/save', {
        id: treeId,
        name: treeName,
        nodes,
        edges,
      });
      if (response.data._id) setTreeId(response.data._id);
      alert('Tree saved successfully!');
      fetchTrees();
    } catch (error) {
      console.error('Error saving tree:', error);
      alert('Failed to save tree.');
    }
  };

  const onLoadTree = async (id) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/trees/${id}`);
      const tree = res.data;
      setTreeId(tree._id);
      setTreeName(tree.name);
      setIsPremium(tree.isPremium || false);
      
      const loadedNodes = tree.nodes.map(n => ({
        ...n,
        data: { ...n.data, onAddNode }
      }));
      setNodes(loadedNodes);
      setEdges(tree.edges);
      setShowLoadMenu(false);
    } catch (error) {
      console.error('Error loading tree:', error);
      alert('Failed to load tree.');
    }
  };

  const onExport = () => {
    if (!isPremium) {
      alert("Exporting is a Premium feature. Please save your tree and upgrade to unlock exports!");
      return;
    }

    // Calculate the bounding box for all current nodes
    const nodesBounds = getNodesBounds(nodes);
    
    // Add padding to ensure nothing is cut off
    const imageWidth = nodesBounds.width + 150;
    const imageHeight = nodesBounds.height + 150;

    // Get the transform needed to fit all nodes
    const transform = getViewportForBounds(
      nodesBounds,
      imageWidth,
      imageHeight,
      0.5,
      2
    );

    const viewport = document.querySelector('.react-flow__viewport');

    toPng(viewport, {
      backgroundColor: '#f8fafc',
      width: imageWidth,
      height: imageHeight,
      style: {
        width: `${imageWidth}px`,
        height: `${imageHeight}px`,
        transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
      },
      pixelRatio: 2, // High resolution output
    }).then((dataUrl) => {
      const link = document.createElement('a');
      link.download = `${treeName || 'FamilyTree'}.png`;
      link.href = dataUrl;
      link.click();
    }).catch(err => {
      console.error('Error exporting tree:', err);
      alert('Failed to export image.');
    });
  };

  const onShare = () => {
    if (!treeId) {
      alert("Please save your tree first to get a shareable link.");
      return;
    }
    const shareUrl = `${window.location.origin}/share/${treeId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      alert("Shareable link copied to clipboard!");
    }).catch(err => {
      console.error('Error copying link:', err);
      alert("Failed to copy link.");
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
        
        <div className="absolute top-5 left-5 z-10 flex gap-3 bg-white/90 backdrop-blur-sm p-3 rounded-xl shadow-lg border border-slate-100 items-center">
          <input
            type="text"
            className="px-3 py-1 font-semibold text-slate-800 bg-transparent outline-none min-w-[200px]"
            value={treeName}
            onChange={(e) => setTreeName(e.target.value)}
            placeholder="Enter Tree Name"
          />
          {isPremium ? (
            <span className="flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-xs font-bold rounded-full shadow-sm">
              <Star size={12} fill="currentColor" /> Premium
            </span>
          ) : (
            <span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs font-bold rounded-full">
              Free Plan (Max 5 Nodes)
            </span>
          )}
        </div>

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
          
          <div className="relative">
            <button 
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-slate-200 transition-colors border border-slate-200"
              onClick={() => setShowLoadMenu(!showLoadMenu)}
            >
              <FolderOpen size={16} /> Load
            </button>
            {showLoadMenu && (
              <div className="absolute bottom-full left-0 mb-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
                <div className="p-2 border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                  Saved Trees
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {savedTrees.length === 0 ? (
                    <div className="p-3 text-sm text-slate-500 text-center">No saved trees yet</div>
                  ) : (
                    savedTrees.map(tree => (
                      <button
                        key={tree._id}
                        className="w-full text-left px-4 py-3 text-sm flex items-center justify-between text-slate-700 hover:bg-blue-50 transition-colors border-b border-slate-50 last:border-0"
                        onClick={() => onLoadTree(tree._id)}
                      >
                        <div className="flex-1 min-w-0 pr-2">
                          <div className="font-semibold truncate">{tree.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(tree.updatedAt).toLocaleDateString()}
                          </div>
                        </div>
                        {tree.isPremium && <Star size={14} className="text-amber-500 flex-shrink-0" fill="currentColor" />}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button 
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-slate-200 transition-colors border border-slate-200 opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={onExport}
          >
            <Download size={16} /> Export
          </button>

          <button 
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-slate-200 transition-colors border border-slate-200"
            onClick={onShare}
          >
            <Share2 size={16} /> Share
          </button>

          {!isPremium && (
            <button 
              className="px-4 py-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-lg font-bold text-sm flex items-center gap-2 hover:from-amber-500 hover:to-orange-600 transition-colors shadow-sm animate-pulse"
              onClick={async () => {
                if (!treeId) {
                  alert("Please save your tree first before upgrading.");
                  return;
                }
                try {
                  const orderRes = await axios.post('http://localhost:5000/api/payment/create-order', { treeId });
                  const order = orderRes.data;

                  const options = {
                    key: "rzp_test_dummykey12345",
                    amount: order.amount,
                    currency: order.currency,
                    name: "Family Tree Builder Premium",
                    description: "Unlimited nodes and High-Res Exports",
                    order_id: order.id,
                    handler: async function (response) {
                      try {
                        const verifyRes = await axios.post('http://localhost:5000/api/payment/verify', {
                          razorpay_order_id: response.razorpay_order_id,
                          razorpay_payment_id: response.razorpay_payment_id,
                          razorpay_signature: response.razorpay_signature,
                          treeId
                        });
                        alert(verifyRes.data.message);
                        setIsPremium(true);
                      } catch (e) {
                        alert("Payment verification failed");
                      }
                    },
                    theme: { color: "#2563eb" }
                  };
                  
                  const rzp = new window.Razorpay(options);
                  rzp.on('payment.failed', function (response){
                    alert(response.error.description);
                  });
                  rzp.open();
                } catch (err) {
                  console.error(err);
                  alert("Failed to initiate payment");
                }
              }}
            >
              <Star size={16} fill="currentColor" /> Upgrade
            </button>
          )}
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
