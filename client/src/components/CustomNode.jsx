import React, { useState } from 'react';
import { Plus, User, UserPlus, Users } from 'lucide-react';
import { Handle, Position } from 'reactflow';

const RadialMenu = ({ onAction, onClose, visible }) => {
  if (!visible) return null;

  const actions = [
    { id: 'parent', icon: <UserPlus size={20} />, label: 'Parent', angle: -90 },
    { id: 'spouse', icon: <Users size={20} />, label: 'Spouse', angle: 0 },
    { id: 'child', icon: <Plus size={20} />, label: 'Child', angle: 90 },
  ];

  const radius = 64;

  return (
    <div className="absolute top-1/2 left-1/2 w-0 h-0 z-50">
      {actions.map((action) => {
        const x = Math.cos((action.angle * Math.PI) / 180) * radius;
        const y = Math.sin((action.angle * Math.PI) / 180) * radius;

        return (
          <button
            key={action.id}
            className="absolute w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-2xl cursor-pointer transition-all duration-200 hover:bg-blue-600 hover:text-white hover:border-blue-600 active:scale-95"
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
    <div className={`flex flex-col items-center gap-2 relative transition-transform duration-300 ${selected ? 'scale-110' : ''}`}>
      <Handle type="target" position={Position.Top} className="!opacity-0 !w-0 !h-0" />
      
      <div 
        className="w-18 h-18 md:w-20 md:h-20 bg-white border-2 border-slate-200 rounded-full shadow-node flex items-center justify-center relative transition-all duration-300 hover:border-blue-500 hover:-translate-y-1 hover:shadow-node-hover cursor-pointer"
        onClick={() => !data.readOnly && setMenuVisible(!menuVisible)}
      >
        {data.image ? (
          <img src={data.image} alt={data.name} className="w-full h-full rounded-full object-cover" />
        ) : (
          <User size={32} className="text-slate-400" />
        )}
        
        {!data.readOnly && (
          <button 
            className="absolute -top-1 -right-1 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform z-10"
            onClick={(e) => {
              e.stopPropagation();
              setMenuVisible(!menuVisible);
            }}
          >
            <Plus size={14} />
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

      <div className="bg-white/90 backdrop-blur-sm px-4 py-1.5 rounded-full shadow-md border border-slate-100 min-w-[90px] text-center">
        <span className="text-xs font-bold text-slate-800 block whitespace-nowrap overflow-hidden text-ellipsis">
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
