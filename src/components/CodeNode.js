import React, { useState, useRef } from 'react';
import './CodeNode.css';

const CodeNode = ({ 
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
  const [isExpanded, setIsExpanded] = useState(true);
  const nodeRef = useRef(null);

  const handleMouseDown = (e) => {
    if (e.target.closest('.connection-point') || e.target.closest('.expand-button')) return;
    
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

  const getFunctionIcon = (column) => {
    if (column.name.toLowerCase().includes('handler')) return '🎯';
    if (column.name.toLowerCase().includes('middleware')) return '⚡';
    if (column.name.toLowerCase().includes('setup') || column.name.toLowerCase().includes('config')) return '⚙️';
    if (column.name.toLowerCase().includes('new') || column.name.toLowerCase().includes('create')) return '🏗️';
    if (column.name.toLowerCase().includes('load')) return '📂';
    return '⚡';
  };

  const getNodeIcon = () => {
    if (table.type === 'package') return '📦';
    if (table.type === 'file') return '📄';
    return '📋';
  };

  const getNodeColor = () => {
    const packagePath = table.fullName || table.name;
    if (packagePath.includes('handlers')) return '#e74c3c';
    if (packagePath.includes('middleware')) return '#f39c12';
    if (packagePath.includes('routes')) return '#3498db';
    if (packagePath.includes('config')) return '#9b59b6';
    if (packagePath.includes('main')) return '#27ae60';
    return '#34495e';
  };

  const getConnectionPointPosition = (columnIndex, side = 'right') => {
    const headerHeight = 50;
    const columnHeight = 32;
    const y = headerHeight + (columnIndex * columnHeight) + (columnHeight / 2);
    return { x: side === 'right' ? 350 : 0, y };
  };

  const visibleColumns = isExpanded ? table.columns : table.columns.slice(0, 3);
  const hasHiddenColumns = table.columns.length > 3;

  return (
    <div
      ref={nodeRef}
      className={`code-node ${table.type} ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''}`}
      style={{
        position: 'absolute',
        left: table.position.x,
        top: table.position.y,
        width: 350,
        zIndex: isDragging ? 1000 : 1
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="code-node-header" style={{ backgroundColor: getNodeColor() }}>
        <div className="node-header-content">
          <div className="node-icon">{getNodeIcon()}</div>
          <div className="node-title-section">
            <h3 className="node-name">
              {table.name}
              {table.isMainPackage && <span className="main-badge">ENTRY</span>}
            </h3>
            {table.fullName !== table.name && (
              <div className="node-full-path">{table.fullName}</div>
            )}
          </div>
          {hasHiddenColumns && (
            <button 
              className="expand-button"
              onClick={() => setIsExpanded(!isExpanded)}
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? '▼' : '▶'}
            </button>
          )}
        </div>
        <div className="function-count">
          {table.columns.length} function{table.columns.length !== 1 ? 's' : ''}
        </div>
      </div>
      
      <div className="code-node-body">
        {visibleColumns.map((column, index) => (
          <div key={column.id || column.name} className={`function-row ${column.isPlaceholder ? 'placeholder' : ''}`}>
            <div className="function-info">
              <span className="function-icon">{getFunctionIcon(column)}</span>
              <div className="function-details">
                <span className="function-name">
                  {column.name}
                  {column.isPlaceholder && <span className="placeholder-badge">inferred</span>}
                </span>
                <span className="function-location">{column.type}</span>
                {column.package && table.type === 'file' && (
                  <span className="function-package">{column.package}</span>
                )}
              </div>
            </div>
            
            {/* Connection point for function calls out */}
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
              title={`Calls from ${column.name}`}
            />
            
            {/* Connection point for function calls in */}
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
              title={`Calls to ${column.name}`}
            />
            
            {/* Call sites indicator */}
            {column.callSites && column.callSites.length > 0 && (
              <div className="call-sites-indicator" title={`${column.callSites.length} call site(s)`}>
                {column.callSites.length}
              </div>
            )}
          </div>
        ))}
        
        {!isExpanded && hasHiddenColumns && (
          <div className="hidden-functions-indicator">
            ... and {table.columns.length - 3} more function{table.columns.length - 3 !== 1 ? 's' : ''}
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeNode;