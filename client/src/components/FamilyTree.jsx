import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react';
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

const initialNodes = [
  {
    id: 'root',
    type: 'custom',
    data: { id: 'root', name: 'Root Person', gender: 'other', onAddNode: () => {} },
    position: { x: 0, y: 0 },
  },
];

const FamilyTree = () => {
  const nodeTypes = useMemo(() => ({
    custom: CustomNode,
  }), []);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [treeName, setTreeName] = useState('New Family Tree');
  const [treeId, setTreeId] = useState(null);
  const [isPremium, setIsPremium] = useState(false);
  const [savedTrees, setSavedTrees] = useState([]);
  const [showLoadMenu, setShowLoadMenu] = useState(false);

  // Use refs to store latest state for stable callbacks
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const isPremiumRef = useRef(isPremium);

  useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
    isPremiumRef.current = isPremium;
  }, [nodes, edges, isPremium]);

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

  const onLayout = useCallback((nodesToLayout, edgesToLayout) => {
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(nodesToLayout, edgesToLayout);
    // Explicitly update both to ensure they stay in sync
    setNodes([...layoutedNodes]);
    setEdges([...layoutedEdges]);
  }, [setNodes, setEdges]);

  const onAddNode = useCallback((sourceId, type) => {
    const currentNodes = nodesRef.current;
    const currentEdges = edgesRef.current;
    const currentIsPremium = isPremiumRef.current;

    if (!currentIsPremium && currentNodes.length >= 5) {
      alert("Free Limit Reached: You can only add up to 5 family members on the free plan. Please save and upgrade to Premium to unlock unlimited nodes!");
      return;
    }

    const newNodeId = `node-${Date.now()}`;
    const newNode = {
      id: newNodeId,
      type: 'custom',
      data: { id: newNodeId, name: 'New Person', gender: 'other', onAddNode },
      position: { x: 0, y: 0 },
    };

    let newEdge;
    if (type === 'child') {
      newEdge = {
        id: `edge-${sourceId}-${newNodeId}`,
        source: sourceId,
        target: newNodeId,
        type: 'smoothstep', // More structured look
        markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
        style: { stroke: '#64748b', strokeWidth: 2, borderRadius: 20 },
        animated: true, // Smooth edge movement
      };
    } else if (type === 'parent') {
      newEdge = {
        id: `edge-${newNodeId}-${sourceId}`,
        source: newNodeId,
        target: sourceId,
        type: 'smoothstep',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
        style: { stroke: '#64748b', strokeWidth: 2, borderRadius: 20 },
        animated: true,
      };
    } else if (type === 'spouse') {
      newEdge = {
        id: `edge-${sourceId}-${newNodeId}`,
        source: sourceId,
        target: newNodeId,
        sourceHandle: 'spouse-right',
        targetHandle: 'spouse-left',
        type: 'smoothstep',
        style: { strokeDasharray: '5,5', stroke: '#64748b', strokeWidth: 2, borderRadius: 20 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
        animated: true,
      };
    }

    const nextNodes = currentNodes.concat(newNode).map(n => ({
        ...n,
        data: { ...n.data, onAddNode }
    }));
    const nextEdges = newEdge ? addEdge(newEdge, currentEdges) : currentEdges;
    
    onLayout(nextNodes, nextEdges);
  }, [onLayout]);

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
        fitViewOptions={{ padding: 0.2, duration: 800 }} // Smooth camera movement
        panOnScroll
        selectionOnDrag
        panOnDrag={[1, 2]}
        zoomOnPinch
      >
        <Background color="#444" variant="dots" gap={24} size={1} />
        <Controls />
        
        <div className="absolute top-5 left-5 right-5 z-10 flex flex-col md:flex-row gap-3 pointer-events-none">
          <div className="flex gap-3 bg-white/90 backdrop-blur-sm p-3 rounded-xl shadow-lg border border-slate-100 items-center pointer-events-auto w-fit">
            <input
              type="text"
              className="px-3 py-1 font-semibold text-slate-800 bg-transparent outline-none min-w-[150px] md:min-w-[200px]"
              value={treeName}
              onChange={(e) => setTreeName(e.target.value)}
              placeholder="Tree Name"
            />
            {isPremium ? (
              <span className="flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[10px] md:text-xs font-bold rounded-full shadow-sm whitespace-nowrap">
                <Star size={10} fill="currentColor" /> Premium
              </span>
            ) : (
              <span className="px-3 py-1 bg-slate-100 text-slate-500 text-[10px] md:text-xs font-bold rounded-full whitespace-nowrap">
                Free (Max 5)
              </span>
            )}
          </div>
        </div>

        <div className="absolute bottom-5 left-5 right-5 z-10 flex flex-wrap justify-center md:justify-start gap-2 md:gap-3 bg-white/80 backdrop-blur-md p-3 rounded-2xl shadow-2xl border border-white/20">
          <button 
            className="p-3 md:px-4 md:py-2 bg-blue-600 text-white rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors shadow-sm flex items-center gap-2"
            onClick={onLayout}
            title="Auto Layout"
          >
            <span className="hidden md:inline">Auto Layout</span>
            <span className="md:hidden">Layout</span>
          </button>
          
          <button 
            className="p-3 md:px-4 md:py-2 bg-slate-800 text-white rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-slate-900 transition-colors shadow-sm"
            onClick={onSave}
            title="Save Tree"
          >
            <Save size={18} />
            <span className="hidden md:inline">Save</span>
          </button>
          
          <div className="relative">
            <button 
              className="p-3 md:px-4 md:py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-slate-200 transition-colors border border-slate-200"
              onClick={() => setShowLoadMenu(!showLoadMenu)}
              title="Load Tree"
            >
              <FolderOpen size={18} />
              <span className="hidden md:inline">Load</span>
            </button>
            {showLoadMenu && (
              <div className="absolute bottom-full left-0 mb-4 w-64 md:w-72 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50">
                <div className="p-3 border-b border-slate-100 bg-slate-50/50 text-[10px] uppercase tracking-wider font-bold text-slate-400">
                  Your Saved Trees
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {savedTrees.length === 0 ? (
                    <div className="p-6 text-sm text-slate-400 text-center italic">No trees saved yet</div>
                  ) : (
                    savedTrees.map(tree => (
                      <button
                        key={tree._id}
                        className="w-full text-left px-5 py-4 text-sm flex items-center justify-between text-slate-700 hover:bg-blue-50/50 transition-colors border-b border-slate-50 last:border-0"
                        onClick={() => onLoadTree(tree._id)}
                      >
                        <div className="flex-1 min-w-0 pr-3">
                          <div className="font-bold truncate text-slate-800">{tree.name}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Edited {new Date(tree.updatedAt).toLocaleDateString()}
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
            className="p-3 md:px-4 md:py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-slate-200 transition-colors border border-slate-200 opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            onClick={onExport}
            disabled={!isPremium}
            title="Export PNG"
          >
            <Download size={18} />
            <span className="hidden md:inline">Export</span>
          </button>

          <button 
            className="p-3 md:px-4 md:py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-slate-200 transition-colors border border-slate-200"
            onClick={onShare}
            title="Share Link"
          >
            <Share2 size={18} />
            <span className="hidden md:inline">Share</span>
          </button>

          {!isPremium && (
            <button 
              className="p-3 md:px-4 md:py-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-xl font-bold text-sm flex items-center gap-2 hover:from-amber-500 hover:to-orange-600 transition-all shadow-lg shadow-orange-200 animate-pulse active:scale-95"
              onClick={async () => {
                if (!treeId) {
                  alert("Save your tree first!");
                  return;
                }
                try {
                  const orderRes = await axios.post('http://localhost:5000/api/payment/create-order', { treeId });
                  const order = orderRes.data;

                  const options = {
                    key: "rzp_test_dummykey12345",
                    amount: order.amount,
                    currency: order.currency,
                    name: "Tree Premium",
                    description: "Unlimited Nodes",
                    order_id: order.id,
                    handler: async function (response) {
                      try {
                        const verifyRes = await axios.post('http://localhost:5000/api/payment/verify', {
                          razorpay_order_id: response.razorpay_order_id,
                          razorpay_payment_id: response.razorpay_payment_id,
                          razorpay_signature: response.razorpay_signature,
                          treeId
                        });
                        alert("Success! Premium Unlocked.");
                        setIsPremium(true);
                      } catch (e) {
                        alert("Verification failed");
                      }
                    },
                    theme: { color: "#2563eb" }
                  };
                  
                  const rzp = new window.Razorpay(options);
                  rzp.open();
                } catch (err) {
                  alert("Failed to start payment");
                }
              }}
            >
              <Star size={18} fill="currentColor" />
              <span className="hidden md:inline">Upgrade</span>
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
