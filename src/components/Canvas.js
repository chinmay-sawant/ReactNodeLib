import React, { useState, useRef, useEffect, useCallback } from 'react';
import Node from './Node';
import CodeNode from './CodeNode';
import ConnectionLine from './ConnectionLine';
import './Canvas.css';

const Canvas = ({ schema, onSchemaUpdate }) => {
  const [tables, setTables] = useState(schema?.tables || []);
  const [relationships, setRelationships] = useState(schema?.relationships || []);
  const [selectedNode, setSelectedNode] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef(null);

  // Update tables and relationships when schema changes
  useEffect(() => {
    if (schema?.tables) {
      // Initialize expansion state for mind map nodes
      const tablesWithState = schema.tables.map(table => ({
        ...table,
        isExpanded: table.isRoot || false // Only root nodes start expanded
      }));
      setTables(tablesWithState);
      setRelationships(schema.relationships || []);
      console.log('Mind map loaded:', tablesWithState?.length, 'nodes,', schema.relationships?.length, 'connections');
    }
  }, [schema]);

  // Handle node expand/collapse
  const handleNodeToggle = useCallback((nodeId) => {
    setTables(prevTables => {
      const updatedTables = prevTables.map(table => 
        table.id === nodeId 
          ? { ...table, isExpanded: !table.isExpanded }
          : table
      );
      
      // Recalculate positions of child nodes when toggling
      const toggledNode = updatedTables.find(t => t.id === nodeId);
      if (toggledNode) {
        updateChildVisibility(updatedTables, toggledNode);
      }
      
      return updatedTables;
    });
  }, []);

  // Update child node visibility based on parent expansion state
  const updateChildVisibility = (tablesList, parentNode) => {
    if (!parentNode.children) return tablesList;
    
    const updateVisibility = (childIds, isVisible, level = parentNode.level + 1) => {
      childIds.forEach(childId => {
        const childIndex = tablesList.findIndex(t => t.id === childId);
        if (childIndex !== -1) {
          tablesList[childIndex] = {
            ...tablesList[childIndex], 
            isVisible: isVisible && parentNode.isExpanded,
            level
          };
          
          // Recursively update grandchildren
          if (tablesList[childIndex].children && tablesList[childIndex].isExpanded) {
            updateVisibility(tablesList[childIndex].children, isVisible && parentNode.isExpanded, level + 1);
          }
        }
      });
    };
    
    updateVisibility(parentNode.children, parentNode.isExpanded);
    return tablesList;
  };

  // Handle node dragging (disabled for mind map - nodes have fixed positions)
  const handleNodeDrag = useCallback((nodeId, newPosition) => {
    // In mind map mode, nodes maintain their hierarchical positions
    // Only allow slight adjustments for readability
    return;
  }, []);

  const handleNodeDragEnd = useCallback((nodeId) => {
    const updatedTables = tables.map(table => 
      table.id === nodeId ? table : table
    );
    
    if (onSchemaUpdate) {
      onSchemaUpdate({
        tables: updatedTables,
        relationships
      });
    }
  }, [tables, relationships, onSchemaUpdate]);

  // Handle canvas panning
  const handleMouseDown = (e) => {
    if (e.target === canvasRef.current) {
      setIsPanning(true);
      setPanStart({
        x: e.clientX - pan.x,
        y: e.clientY - pan.y
      });
      setSelectedNode(null);
    }
  };

  const handleMouseMove = (e) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  // Handle zoom
  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.min(Math.max(zoom * delta, 0.1), 3);
    setZoom(newZoom);
  };

  // Reset view
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedNode(null);
  };

  // Fit to view
  const fitToView = () => {
    if (tables.length === 0) return;

    const padding = 50;
    const minX = Math.min(...tables.map(t => t.position.x)) - padding;
    const minY = Math.min(...tables.map(t => t.position.y)) - padding;
    const maxX = Math.max(...tables.map(t => {
      const nodeWidth = (t.type === 'package' || t.type === 'file') ? 350 : 280;
      return t.position.x + nodeWidth;
    })) + padding;
    const maxY = Math.max(...tables.map(t => {
      const headerHeight = (t.type === 'package' || t.type === 'file') ? 50 : 40;
      const columnHeight = (t.type === 'package' || t.type === 'file') ? 32 : 30;
      return t.position.y + (t.columns.length * columnHeight) + headerHeight;
    })) + padding;

    const canvasRect = canvasRef.current.getBoundingClientRect();
    const contentWidth = maxX - minX;
    const contentHeight = maxY - minY;
    
    const scaleX = canvasRect.width / contentWidth;
    const scaleY = canvasRect.height / contentHeight;
    const newZoom = Math.min(scaleX, scaleY, 1);

    setZoom(newZoom);
    setPan({
      x: (canvasRect.width - contentWidth * newZoom) / 2 - minX * newZoom,
      y: (canvasRect.height - contentHeight * newZoom) / 2 - minY * newZoom
    });
  };

  // Get connection point position for mind map relationships
  const getConnectionPoint = (tableId, columnName, side = 'right') => {
    const table = tables.find(t => t.id === tableId);
    if (!table || (table.isVisible === false)) {
      return { x: 0, y: 0 };
    }

    const nodeWidth = 280;
    const nodeHeight = 80;
    const nodeX = table.position.x;
    const nodeY = table.position.y;
    
    // Mind map connections: right side for outgoing, left side for incoming
    const x = side === 'right' ? nodeX + nodeWidth : nodeX;
    const y = nodeY + (nodeHeight / 2); // Center vertically

    return { x, y };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseup', handleMouseUp);
      canvas.addEventListener('wheel', handleWheel, { passive: false });

      return () => {
        canvas.removeEventListener('mousemove', handleMouseMove);
        canvas.removeEventListener('mouseup', handleMouseUp);
        canvas.removeEventListener('wheel', handleWheel);
      };
    }
  }, [isPanning, panStart, zoom]);

  return (
    <div className="canvas-container">
      <div className="canvas-controls">
        <button onClick={resetView} className="control-button">
          🔄 Reset View
        </button>
        <button onClick={fitToView} className="control-button">
          📐 Fit to View
        </button>
        <button 
          onClick={() => {
            // Expand all nodes
            setTables(prevTables => 
              prevTables.map(table => ({ ...table, isExpanded: true, isVisible: true }))
            );
          }}
          className="control-button"
        >
          📖 Expand All
        </button>
        <button 
          onClick={() => {
            // Collapse all except root
            setTables(prevTables => 
              prevTables.map(table => ({ 
                ...table, 
                isExpanded: table.isRoot,
                isVisible: table.isRoot || table.level === 1
              }))
            );
          }}
          className="control-button"
        >
          📕 Collapse All
        </button>
        <div className="zoom-info">
          Zoom: {(zoom * 100).toFixed(0)}%
        </div>
      </div>
      
      <div
        ref={canvasRef}
        className={`canvas ${isPanning ? 'panning' : ''}`}
        onMouseDown={handleMouseDown}
      >
        <div
          className="canvas-content"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0'
          }}
        >
          {/* Render connection lines */}
          <svg
            className="connections-layer"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              overflow: 'visible'
            }}
          >

            
            {relationships
              .filter(relationship => {
                // Only show connections where both nodes are visible
                const fromTable = tables.find(t => t.id === relationship.fromTable);
                const toTable = tables.find(t => t.id === relationship.toTable);
                return fromTable?.isVisible !== false && toTable?.isVisible !== false;
              })
              .map(relationship => {
                const fromPoint = getConnectionPoint(
                  relationship.fromTable, 
                  relationship.fromColumn, 
                  'right'
                );
                const toPoint = getConnectionPoint(
                  relationship.toTable, 
                  relationship.toColumn, 
                  'left'
                );

                // Skip invalid connections
                if ((fromPoint.x === 0 && fromPoint.y === 0) || (toPoint.x === 0 && toPoint.y === 0)) {
                  return null;
                }

                return (
                  <ConnectionLine
                    key={relationship.id}
                    from={fromPoint}
                    to={toPoint}
                    relationship={relationship}
                    isMindMap={true}
                  />
                );
              })}
          </svg>

          {/* Render visible mind map nodes */}
          <div className="nodes-layer">
            {tables
              .filter(table => table.isVisible !== false) // Show nodes that are not explicitly hidden
              .map(table => {
                const NodeComponent = table.type === 'mindmap-node' ? CodeNode : Node;
                return (
                  <NodeComponent
                    key={table.id}
                    table={table}
                    onDrag={handleNodeDrag}
                    onDragEnd={handleNodeDragEnd}
                    onToggle={handleNodeToggle}
                    getConnectionPoint={getConnectionPoint}
                    isSelected={selectedNode === table.id}
                    onSelect={setSelectedNode}
                    isMindMap={true}
                  />
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Canvas;