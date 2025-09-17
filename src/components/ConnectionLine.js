import React from 'react';

const ConnectionLine = ({ from, to, relationship, isMindMap = false }) => {
  console.log('ConnectionLine rendering with:', { from, to, relationship: relationship.type, isMindMap });
  
  // Don't render if points are invalid
  if (!from || !to || (from.x === 0 && from.y === 0) || (to.x === 0 && to.y === 0)) {
    console.log('Skipping ConnectionLine - invalid points');
    return null;
  }
  
  // Calculate the path - mind map uses simpler straight lines with slight curves
  const calculatePath = () => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    
    if (isMindMap) {
      // Mind map connections: mostly horizontal with gentle curve
      const midX = from.x + (dx * 0.7); // 70% of the way horizontally
      
      // Simple curved path for mind maps - like NotebookLM
      return `M ${from.x} ${from.y} Q ${midX} ${from.y}, ${midX} ${from.y + dy / 2} T ${to.x} ${to.y}`;
    } else {
      // Enhanced bendable curve for regular mode
      let controlOffset = Math.min(Math.max(Math.abs(dx) * 0.4, 80), 200);
      
      const verticalSeparation = Math.abs(dy);
      if (verticalSeparation > 100) {
        controlOffset = Math.max(controlOffset, verticalSeparation * 0.3);
      }
      
      let cp1x, cp1y, cp2x, cp2y;
      
      if (Math.abs(dx) > Math.abs(dy)) {
        cp1x = from.x + controlOffset;
        cp1y = from.y + (dy * 0.1);
        cp2x = to.x - controlOffset;
        cp2y = to.y - (dy * 0.1);
      } else {
        const midX = (from.x + to.x) / 2;
        cp1x = midX + (dx > 0 ? controlOffset * 0.5 : -controlOffset * 0.5);
        cp1y = from.y + (dy * 0.3);
        cp2x = midX + (dx > 0 ? controlOffset * 0.5 : -controlOffset * 0.5);
        cp2y = to.y - (dy * 0.3);
      }
      
      return `M ${from.x} ${from.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${to.x} ${to.y}`;
    }
  };

  // Get relationship color - NotebookLM style
  const getRelationshipColor = () => {
    if (isMindMap) {
      // Google colors for mind map
      switch (relationship.type) {
        case 'mind-map-connection':
          return '#5f6368'; // Google gray
        case 'function-call':
          return '#1a73e8'; // Google blue
        default:
          return '#5f6368';
      }
    } else {
      // Original colors for regular mode
      switch (relationship.type) {
        case 'one-to-one':
          return '#e74c3c';
        case 'one-to-many':
          return '#3498db';
        case 'many-to-many':
          return '#9b59b6';
        case 'function-call':
          return '#f39c12';
        default:
          return '#34495e';
      }
    }
  };

  // Create arrow marker
  const getArrowPath = () => {
    const arrowSize = 8;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    
    const arrowX1 = to.x - arrowSize * Math.cos(angle - Math.PI / 6);
    const arrowY1 = to.y - arrowSize * Math.sin(angle - Math.PI / 6);
    const arrowX2 = to.x - arrowSize * Math.cos(angle + Math.PI / 6);
    const arrowY2 = to.y - arrowSize * Math.sin(angle + Math.PI / 6);
    
    return `M ${to.x} ${to.y} L ${arrowX1} ${arrowY1} M ${to.x} ${to.y} L ${arrowX2} ${arrowY2}`;
  };

  // Get relationship symbol
  const getRelationshipSymbol = () => {
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2;
    
    let symbol = '';
    switch (relationship.type) {
      case 'one-to-one':
        symbol = '1:1';
        break;
      case 'one-to-many':
        symbol = '1:N';
        break;
      case 'many-to-many':
        symbol = 'N:M';
        break;
      case 'function-call':
        symbol = '📞';
        break;
      default:
        symbol = '';
    }
    
    if (!symbol) return null;
    
    return (
      <text
        x={midX}
        y={midY - 8}
        textAnchor="middle"
        fontSize={relationship.type === 'function-call' ? '12' : '10'}
        fill={getRelationshipColor()}
        fontFamily="Arial, sans-serif"
        fontWeight="bold"
        className="relationship-label"
      >
        {symbol}
      </text>
    );
  };

  const color = getRelationshipColor();
  const pathData = calculatePath();
  
  return (
    <g className="connection-line">
      {/* Connection path shadow/glow for better visibility */}
      <path
        d={pathData}
        stroke={color}
        strokeWidth="8"
        fill="none"
        opacity="0.15"
        className="connection-shadow"
      />
      
      {/* Main connection path with enhanced styling */}
      <path
        d={pathData}
        stroke={color}
        strokeWidth="3"
        fill="none"
        strokeDasharray={
          relationship.type === 'many-to-many' ? '8,4' : 
          relationship.type === 'function-call' ? '6,3' : 
          'none'
        }
        strokeLinecap="round"
        strokeLinejoin="round"
        className="connection-path"
        style={{
          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
          transition: 'all 0.3s ease'
        }}
      />
      
      {/* Arrow at the end */}
      <path
        d={getArrowPath()}
        stroke={color}
        strokeWidth="3"
        fill={color}
        strokeLinecap="round"
        className="connection-arrow"
      />
      
      {/* Relationship type label with background */}
      {getRelationshipSymbol()}
      
      {/* Start point indicator */}
      <circle
        cx={from.x}
        cy={from.y}
        r="4"
        fill={color}
        stroke="white"
        strokeWidth="1"
        className="connection-start"
      />
      
      {/* End point indicator */}
      <circle
        cx={to.x}
        cy={to.y}
        r="4"
        fill={color}
        stroke="white"
        strokeWidth="1"
        className="connection-end"
      />
      
      {/* Hover area for better interaction */}
      <path
        d={pathData}
        stroke="transparent"
        strokeWidth="16"
        fill="none"
        className="connection-hover-area"
        style={{ cursor: 'pointer' }}
      >
        <title>
          {`${relationship.fromTable}.${relationship.fromColumn} → ${relationship.toTable}.${relationship.toColumn} (${relationship.type})`}
        </title>
      </path>
    </g>
  );
};

export default ConnectionLine;