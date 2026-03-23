import React, { useState } from 'react';
import { Plus, User, UserPlus, Users, Child } from 'lucide-react';
import { Handle, Position } from 'reactflow';

const RadialMenu = ({ onAction, onClose, visible }) => {
  if (!visible) return null;

  const actions = [
    { id: 'parent', icon: <UserPlus size={16} />, label: 'Parent', angle: -90 },
    { id: 'spouse', icon: <Users size={16} />, label: 'Spouse', angle: 0 },
    { id: 'child', icon: <Plus size={16} />, label: 'Child', angle: 90 },
  ];

  const radius = 50;

  return (
    <div className="radial-menu-container">
      {actions.map((action) => {
        const x = Math.cos((action.angle * Math.PI) / 180) * radius;
        const y = Math.sin((action.angle * Math.PI) / 180) * radius;

        return (
          <button
            key={action.id}
            className="radial-button"
            style={{
              position: 'absolute',
              left: `calc(50% + ${x}px)`,
              top: `calc(50% + ${y}px)`,
              transform: 'translate(-50%, -50%)',
            }}
            title={action.label}
            onClick={(e) => {
              e.stopPropagation();
              onAction(action.id);
              onClose();
            }}
          >
            {action.icon}
          </button>
        );
      })}
    </div>
  );
};

const CustomNode = ({ data, selected }) => {
  const [menuVisible, setMenuVisible] = useState(false);

  return (
    <div className={`node-wrapper ${selected ? 'selected' : ''}`}>
      <Handle type="target" position={Position.Top} className="handle-hidden" />
      
      <div className="custom-node-circle" onClick={() => setMenuVisible(!menuVisible)}>
        {data.image ? <img src={data.image} alt={data.name} /> : <User size={28} color="#94a3b8" />}
        
        <button className="node-plus-btn" onClick={(e) => {
          e.stopPropagation();
          setMenuVisible(!menuVisible);
        }}>
          <Plus size={12} />
        </button>

        {menuVisible && (
          <RadialMenu 
            visible={menuVisible} 
            onClose={() => setMenuVisible(false)} 
            onAction={(type) => data.onAddNode(data.id, type)}
          />
        )}
      </div>

      <div className="node-label">
        <span className="node-name">{data.name}</span>
      </div>

      <Handle type="source" position={Position.Bottom} className="handle-hidden" />
      <Handle type="source" position={Position.Right} id="spouse-right" className="handle-hidden" />
      <Handle type="target" position={Position.Left} id="spouse-left" className="handle-hidden" />
    </div>
  );
};

export default CustomNode;
