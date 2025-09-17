/**
 * Transforms code analysis data into visualization schema
 */

export const transformCodeAnalysisToSchema = (analysisData) => {
  if (!Array.isArray(analysisData)) {
    throw new Error('Analysis data must be an array');
  }

  // Create mind map structure - hierarchical organization
  const allFunctions = new Map();
  const callGraph = new Map(); // caller -> [callees]
  const reverseCallGraph = new Map(); // callee -> [callers]
  const referencedCallers = new Set();

  // First pass: collect all functions and build call graph
  analysisData.forEach(item => {
    const def = item.definition;
    
    allFunctions.set(def.id, {
      ...def,
      callSites: item.callSites || []
    });

    // Build call graph relationships
    item.callSites?.forEach(callSite => {
      if (callSite.callerId) {
        referencedCallers.add(callSite.callerId);
        
        // caller -> callee
        if (!callGraph.has(callSite.callerId)) {
          callGraph.set(callSite.callerId, []);
        }
        callGraph.get(callSite.callerId).push(def.id);
        
        // callee -> caller (reverse)
        if (!reverseCallGraph.has(def.id)) {
          reverseCallGraph.set(def.id, []);
        }
        reverseCallGraph.get(def.id).push(callSite.callerId);
      }
    });
  });

  // Create placeholder functions for missing callers
  referencedCallers.forEach(callerId => {
    if (!allFunctions.has(callerId)) {
      const parts = callerId.split('.');
      const functionName = parts[parts.length - 1];
      const packageName = parts.slice(0, -1).join('/') || 'main';
      
      allFunctions.set(callerId, {
        id: callerId,
        name: functionName,
        package: packageName,
        filePath: functionName === 'main' ? 'main.go' : `${packageName}.go`,
        line: 1,
        isPlaceholder: true,
        callSites: []
      });
    }
  });

  // Find root nodes (functions with no callers - typically main)
  const rootNodes = [];
  allFunctions.forEach((func, funcId) => {
    if (!reverseCallGraph.has(funcId) || reverseCallGraph.get(funcId).length === 0) {
      rootNodes.push(funcId);
    }
  });

  // Ensure main is prioritized as root if it exists
  const mainNodeId = Array.from(allFunctions.keys()).find(id => 
    allFunctions.get(id).name === 'main' || id.includes('.main')
  );
  if (mainNodeId && !rootNodes.includes(mainNodeId)) {
    rootNodes.unshift(mainNodeId);
  }

  // Create mind map layout
  const tables = [];
  const relationships = [];
  const nodePositions = new Map();
  const visitedNodes = new Set();
  
  // Mind map configuration
  const MIND_MAP_CONFIG = {
    rootX: 100,
    rootY: 300,
    levelSpacing: 400,
    nodeSpacing: 120,
    nodeWidth: 300,
    nodeHeight: 100
  };

  // Calculate hierarchical positions using breadth-first traversal
  const calculateMindMapPositions = (rootId) => {
    const queue = [{ id: rootId, level: 0, siblingIndex: 0 }];
    const levelCounts = new Map();
    
    while (queue.length > 0) {
      const { id, level, siblingIndex } = queue.shift();
      
      if (visitedNodes.has(id)) continue;
      visitedNodes.add(id);
      
      // Calculate position
      const x = MIND_MAP_CONFIG.rootX + (level * MIND_MAP_CONFIG.levelSpacing);
      
      // Count nodes at this level for centering
      if (!levelCounts.has(level)) {
        levelCounts.set(level, 0);
      }
      const levelCount = levelCounts.get(level);
      levelCounts.set(level, levelCount + 1);
      
      // Calculate Y position with vertical centering
      const totalNodesAtLevel = (callGraph.get(id) || []).length || 1;
      const y = MIND_MAP_CONFIG.rootY + (levelCount * MIND_MAP_CONFIG.nodeSpacing) - 
                ((totalNodesAtLevel - 1) * MIND_MAP_CONFIG.nodeSpacing / 2);
      
      nodePositions.set(id, { x, y, level });
      
      // Add children to queue
      const callees = callGraph.get(id) || [];
      callees.forEach((calleeId, index) => {
        if (!visitedNodes.has(calleeId)) {
          queue.push({ id: calleeId, level: level + 1, siblingIndex: index });
        }
      });
    }
  };

  // Process each root node
  rootNodes.forEach((rootId, rootIndex) => {
    // Adjust root position for multiple roots
    MIND_MAP_CONFIG.rootY = 200 + (rootIndex * 400);
    calculateMindMapPositions(rootId);
  });

  // Create table nodes
  allFunctions.forEach((func, funcId) => {
    const position = nodePositions.get(funcId) || { x: 100, y: 100, level: 0 };
    const isRoot = rootNodes.includes(funcId);
    const level = position.level || 0;

    tables.push({
      id: funcId,
      name: func.name,
      fullName: `${func.package}.${func.name}`,
      package: func.package,
      filePath: func.filePath,
      line: func.line,
      position,
      type: 'mindmap-node',
      level,
      isRoot,
      isPlaceholder: func.isPlaceholder,
      hasChildren: (callGraph.get(funcId) || []).length > 0,
      children: callGraph.get(funcId) || [],
      isExpanded: false, // All nodes start collapsed except root
      isVisible: isRoot || level === 1, // Show root and first level initially
      columns: [{
        name: func.name,
        type: func.isPlaceholder ? `${func.filePath}:${func.line} (inferred)` : `${func.filePath}:${func.line}`,
        isPrimaryKey: true,
        isNotNull: true,
        id: funcId,
        filePath: func.filePath,
        line: func.line,
        isPlaceholder: func.isPlaceholder
      }]
    });

  });

  // Create mind map relationships (caller -> callee)
  callGraph.forEach((callees, callerId) => {
    callees.forEach((calleeId, index) => {
      if (allFunctions.has(callerId) && allFunctions.has(calleeId)) {
        const caller = allFunctions.get(callerId);
        const callee = allFunctions.get(calleeId);
        
        relationships.push({
          id: `${callerId}_to_${calleeId}_${index}`,
          fromTable: callerId,
          fromColumn: caller.name,
          toTable: calleeId,
          toColumn: callee.name,
          type: 'mind-map-connection',
          metadata: {
            fromLevel: nodePositions.get(callerId)?.level || 0,
            toLevel: nodePositions.get(calleeId)?.level || 0,
            connectionType: 'parent-child'
          }
        });
      }
    });
  });

  return {
    tables,
    relationships,
    metadata: {
      type: 'mind-map-analysis',
      totalFunctions: analysisData.length,
      totalNodes: tables.length,
      totalRelationships: relationships.length,
      rootNodes: rootNodes.length
    }
  };
};

export const transformFileAnalysisToSchema = (analysisData) => {
  if (!Array.isArray(analysisData)) {
    throw new Error('Analysis data must be an array');
  }

  // Group functions by file for file-based visualization
  const fileGroups = new Map();
  const allFunctions = new Map();

  // First pass: collect all function definitions by file
  analysisData.forEach(item => {
    const def = item.definition;
    const filePath = def.filePath;
    
    if (!fileGroups.has(filePath)) {
      fileGroups.set(filePath, []);
    }
    
    fileGroups.get(filePath).push({
      ...def,
      callSites: item.callSites || []
    });
    
    allFunctions.set(def.id, {
      ...def,
      callSites: item.callSites || []
    });
  });

  // Create tables (nodes) for each file
  const tables = [];
  const relationships = [];
  let nodesPerRow = Math.ceil(Math.sqrt(fileGroups.size));

  Array.from(fileGroups.entries()).forEach(([filePath, functions], index) => {
    // Calculate position for this file node
    const row = Math.floor(index / nodesPerRow);
    const col = index % nodesPerRow;
    
    const position = {
      x: col * 400 + 50,
      y: row * 400 + 50
    };

    // Create columns representing functions in this file
    const columns = functions.map(func => ({
      name: func.name,
      type: `Line ${func.line}`,
      isPrimaryKey: false,
      isNotNull: true,
      id: func.id,
      package: func.package,
      line: func.line,
      callSites: func.callSites
    }));

    const fileName = filePath.split('/').pop() || filePath;
    
    tables.push({
      id: filePath,
      name: fileName,
      fullName: filePath,
      position,
      columns,
      type: 'file'
    });

    // Create relationships for function calls
    functions.forEach(func => {
      func.callSites.forEach((callSite, callIndex) => {
        const callerId = callSite.callerId;
        if (callerId && allFunctions.has(callerId)) {
          const callerFunc = allFunctions.get(callerId);
          const callerFile = callerFunc.filePath;
          
          // Create relationship from caller file to callee file
          relationships.push({
            id: `${callerId}_calls_${func.id}_${callIndex}`,
            fromTable: callerFile,
            fromColumn: callerFunc.name,
            toTable: filePath,
            toColumn: func.name,
            type: 'function-call',
            metadata: {
              callerPackage: callerFunc.package,
              callerLine: callerFunc.line,
              callSiteFile: callSite.filePath,
              callSiteLine: callSite.line,
              direction: 'caller-to-callee'
            }
          });
        }
      });
    });
  });

  return {
    tables,
    relationships,
    metadata: {
      type: 'file-analysis',
      totalFunctions: analysisData.length,
      totalFiles: fileGroups.size,
      totalRelationships: relationships.length
    }
  };
};

export const getAnalysisStats = (analysisData) => {
  if (!Array.isArray(analysisData)) return null;

  const packages = new Set();
  const files = new Set();
  let totalCallSites = 0;

  analysisData.forEach(item => {
    packages.add(item.definition.package);
    files.add(item.definition.filePath);
    totalCallSites += (item.callSites || []).length;
  });

  return {
    totalFunctions: analysisData.length,
    totalPackages: packages.size,
    totalFiles: files.size,
    totalCallSites,
    avgCallSitesPerFunction: totalCallSites / analysisData.length
  };
};