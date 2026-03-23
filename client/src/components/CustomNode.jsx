import React, { useState } from 'react';
import { Plus, User, UserPlus, Users } from 'lucide-react';
import { Handle, Position } from 'reactflow';

const RadialMenu = ({ onAction, onClose, visible }) => {
  if (!visible) return null;

  const actions = [
    { id: 'parent', icon: <UserPlus size={16} />, label: 'Parent', angle: -90 },
    { id: 'spouse', icon: <Users size={16} />, label: 'Spouse', angle: 0 },
    { id: 'child', icon: <Plus size={16} />, label: 'Child', angle: 90 },
  ];

  const radius = 54;

  return (
    <div className="absolute top-1/2 left-1/2 w-0 h-0 z-50">
      {actions.map((action) => {
        const x = Math.cos((action.angle * Math.PI) / 180) * radius;
        const y = Math.sin((action.angle * Math.PI) / 180) * radius;

        return (
          <button
            key={action.id}
            className="absolute w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-lg cursor-pointer transition-all duration-200 hover:bg-blue-500 hover:text-white hover:border-blue-500 hover:scale-110"
            style={{
              left: `${x}px`,
              top: `${y}px`,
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
    <div className={`flex flex-col items-center gap-2 relative ${selected ? 'scale-105' : ''}`}>
      <Handle type="target" position={Position.Top} className="!opacity-0 !w-0 !h-0" />
      
      <div 
        className="w-16 h-16 bg-white border-2 border-slate-200 rounded-full shadow-node flex items-center justify-center relative transition-all duration-300 hover:border-blue-500 hover:-translate-y-1 hover:shadow-node-hover cursor-pointer"
        onClick={() => !data.readOnly && setMenuVisible(!menuVisible)}
      >
        {data.image ? (
          <img src={data.image} alt={data.name} className="w-full h-full rounded-full object-cover" />
        ) : (
          <User size={28} className="text-slate-400" />
        )}
        
        {!data.readOnly && (
          <button 
            className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center shadow-sm hover:scale-110 transition-transform z-10"
            onClick={(e) => {
              e.stopPropagation();
              setMenuVisible(!menuVisible);
            }}
          >
            <Plus size={12} />
          </button>
        )}

        {!data.readOnly && menuVisible && (
          <RadialMenu 
            visible={menuVisible} 
            onClose={() => setMenuVisible(false)} 
            onAction={(type) => data.onAddNode(data.id, type)}
          />
        )}
      </div>

      <div className="bg-white px-3 py-1 rounded-full shadow-sm border border-slate-100 min-w-[80px] text-center">
        <span className="text-xs font-bold text-slate-700 block whitespace-nowrap overflow-hidden text-ellipsis">
          {data.name}
        </span>
      </div>

      <Handle type="source" position={Position.Bottom} className="!opacity-0 !w-0 !h-0" />
      <Handle type="source" position={Position.Right} id="spouse-right" className="!opacity-0 !w-0 !h-0" />
      <Handle type="target" position={Position.Left} id="spouse-left" className="!opacity-0 !w-0 !h-0" />
    </div>
  );
};

export default CustomNode;
