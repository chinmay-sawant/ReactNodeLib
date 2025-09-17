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
      setTables(schema.tables);
      setRelationships(schema.relationships || []);
      console.log('Canvas updated:', schema.tables?.length, 'nodes,', schema.relationships?.length, 'connections');
    }
  }, [schema]);

  // Handle node dragging
  const handleNodeDrag = useCallback((nodeId, newPosition) => {
    setTables(prevTables => 
      prevTables.map(table => 
        table.id === nodeId 
          ? { ...table, position: newPosition }
          : table
      )
    );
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

  // Get connection point position for relationships
  const getConnectionPoint = (tableId, columnName, side = 'right') => {
    const table = tables.find(t => t.id === tableId);
    if (!table) {
      console.log(`Table not found for ID: ${tableId}. Available tables:`, tables.map(t => ({ id: t.id, name: t.name })));
      return { x: 0, y: 0 };
    }

    const columnIndex = table.columns.findIndex(col => col.name === columnName);
    if (columnIndex === -1) {
      console.log(`Column '${columnName}' not found in table '${table.name}'. Available columns:`, table.columns.map(c => c.name));
      return { x: 0, y: 0 };
    }

    const headerHeight = table.type === 'package' || table.type === 'file' ? 50 : 40;
    const columnHeight = table.type === 'package' || table.type === 'file' ? 32 : 30;
    const nodeWidth = table.type === 'package' || table.type === 'file' ? 350 : 280;
    const nodeX = table.position.x;
    const nodeY = table.position.y;
    
    const x = side === 'right' ? nodeX + nodeWidth : nodeX;
    const y = nodeY + headerHeight + (columnIndex * columnHeight) + (columnHeight / 2);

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

            
            {relationships.map(relationship => {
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

              // Debug: only log if points are invalid
              if ((fromPoint.x === 0 && fromPoint.y === 0) || (toPoint.x === 0 && toPoint.y === 0)) {
                console.log('Invalid points for relationship:', relationship);
                console.log('FromPoint:', fromPoint, 'ToPoint:', toPoint);
              }

              return (
                <ConnectionLine
                  key={relationship.id}
                  from={fromPoint}
                  to={toPoint}
                  relationship={relationship}
                />
              );
            })}
          </svg>

          {/* Render nodes */}
          <div className="nodes-layer">
            {tables.map(table => {
              const NodeComponent = table.type === 'package' || table.type === 'file' ? CodeNode : Node;
              return (
                <NodeComponent
                  key={table.id}
                  table={table}
                  onDrag={handleNodeDrag}
                  onDragEnd={handleNodeDragEnd}
                  getConnectionPoint={getConnectionPoint}
                  isSelected={selectedNode === table.id}
                  onSelect={setSelectedNode}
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