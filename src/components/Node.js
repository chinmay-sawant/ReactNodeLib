import React, { useState, useRef } from 'react';
import './Node.css';

const Node = ({ 
  table, 
  onDragStart, 
  onDrag, 
  onDragEnd, 
  getConnectionPoint,
  isSelected,
  onSelect 
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const nodeRef = useRef(null);

  const handleMouseDown = (e) => {
    if (e.target.closest('.connection-point')) return;
    
    const rect = nodeRef.current.getBoundingClientRect();
    const parent = nodeRef.current.offsetParent.getBoundingClientRect();
    
    setDragOffset({
      x: e.clientX - (rect.left - parent.left),
      y: e.clientY - (rect.top - parent.top)
    });
    
    setIsDragging(true);
    onSelect && onSelect(table.id);
    onDragStart && onDragStart(table.id, { x: e.clientX, y: e.clientY });
    
    e.preventDefault();
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    const parent = nodeRef.current.offsetParent.getBoundingClientRect();
    const newPosition = {
      x: e.clientX - parent.left - dragOffset.x,
      y: e.clientY - parent.top - dragOffset.y
    };
    
    onDrag && onDrag(table.id, newPosition);
  };

  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false);
      onDragEnd && onDragEnd(table.id);
    }
  };

  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragOffset]);

  const getColumnIcon = (column) => {
    if (column.isPrimaryKey) return '🔑';
    if (column.name.endsWith('_id')) return '🔗';
    return '';
  };

  const getConnectionPointPosition = (columnIndex, side = 'right') => {
    const headerHeight = 40;
    const columnHeight = 30;
    const y = headerHeight + (columnIndex * columnHeight) + (columnHeight / 2);
    return { x: side === 'right' ? 280 : 0, y };
  };

  return (
    <div
      ref={nodeRef}
      className={`node ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''}`}
      style={{
        position: 'absolute',
        left: table.position.x,
        top: table.position.y,
        width: 280,
        zIndex: isDragging ? 1000 : 1
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="node-header">
        <div className="table-icon">📋</div>
        <h3 className="table-name">{table.name}</h3>
      </div>
      
      <div className="node-body">
        {table.columns.map((column, index) => (
          <div key={column.name} className="column-row">
            <div className="column-info">
              <span className="column-icon">{getColumnIcon(column)}</span>
              <span className={`column-name ${column.isPrimaryKey ? 'primary-key' : ''}`}>
                {column.name}
              </span>
              <span className="column-type">{column.type}</span>
            </div>
            
            {/* Connection points for foreign keys */}
            {column.name.endsWith('_id') && (
              <div
                className="connection-point left"
                style={{
                  position: 'absolute',
                  left: -8,
                  top: getConnectionPointPosition(index, 'left').y - 6
                }}
                data-table={table.id}
                data-column={column.name}
                data-side="left"
              />
            )}
            
            {/* Connection points for primary keys */}
            {column.isPrimaryKey && (
              <div
                className="connection-point right"
                style={{
                  position: 'absolute',
                  right: -8,
                  top: getConnectionPointPosition(index, 'right').y - 6
                }}
                data-table={table.id}
                data-column={column.name}
                data-side="right"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Node;