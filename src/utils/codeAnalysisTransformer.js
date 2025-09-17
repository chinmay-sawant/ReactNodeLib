/**
 * Transforms code analysis data into visualization schema
 */

export const transformCodeAnalysisToSchema = (analysisData) => {
  if (!Array.isArray(analysisData)) {
    throw new Error('Analysis data must be an array');
  }

  // Group functions by package for better organization
  const packageGroups = new Map();
  const allFunctions = new Map();
  const referencedCallers = new Set();

  // First pass: collect all function definitions
  analysisData.forEach(item => {
    const def = item.definition;
    const packageName = def.package;
    
    if (!packageGroups.has(packageName)) {
      packageGroups.set(packageName, []);
    }
    
    packageGroups.get(packageName).push({
      ...def,
      callSites: item.callSites || []
    });
    
    allFunctions.set(def.id, {
      ...def,
      callSites: item.callSites || []
    });

    // Collect all caller IDs that are referenced but might not have definitions
    item.callSites?.forEach(callSite => {
      if (callSite.callerId) {
        referencedCallers.add(callSite.callerId);
      }
    });
  });

  // Create placeholder functions for callers that don't have definitions
  referencedCallers.forEach(callerId => {
    if (!allFunctions.has(callerId)) {
      // Parse the caller ID to extract package and function name
      const parts = callerId.split('.');
      const functionName = parts[parts.length - 1];
      const packageName = parts.slice(0, -1).join('/') || 'main';
      
      // Create placeholder definition
      const placeholderDef = {
        id: callerId,
        name: functionName,
        package: packageName,
        filePath: functionName === 'main' ? 'main.go' : `${packageName}.go`,
        line: 1,
        isPlaceholder: true
      };

      if (!packageGroups.has(packageName)) {
        packageGroups.set(packageName, []);
      }
      
      packageGroups.get(packageName).push({
        ...placeholderDef,
        callSites: []
      });
      
      allFunctions.set(callerId, {
        ...placeholderDef,
        callSites: []
      });
    }
  });

  // Create tables (nodes) for each package with improved layout
  const tables = [];
  const relationships = [];
  const nodeWidth = 350;
  const nodeSpacing = 450;
  const rowSpacing = 600;
  
  // Separate main/entry packages from others for better layout
  const packageEntries = Array.from(packageGroups.entries());
  const mainPackages = packageEntries.filter(([name]) => 
    name.includes('main') || name === 'employeeapp'
  );
  const otherPackages = packageEntries.filter(([name]) => 
    !name.includes('main') && name !== 'employeeapp'
  );
  
  // Organize layout: main packages at top, others below
  const organizedPackages = [...mainPackages, ...otherPackages];
  let nodesPerRow = Math.min(Math.ceil(Math.sqrt(organizedPackages.length)), 4);

  organizedPackages.forEach(([packageName, functions], index) => {
    // Calculate position for this package node
    const row = Math.floor(index / nodesPerRow);
    const col = index % nodesPerRow;
    
    // Add extra spacing for main packages
    const isMainPackage = mainPackages.some(([name]) => name === packageName);
    const yOffset = isMainPackage ? 0 : mainPackages.length > 0 ? rowSpacing * Math.ceil(mainPackages.length / nodesPerRow) : 0;
    
    const position = {
      x: col * nodeSpacing + 100,
      y: row * rowSpacing + 100 + yOffset
    };

    // Create columns representing functions in this package
    const columns = functions.map(func => ({
      name: func.name,
      type: func.isPlaceholder ? `${func.filePath}:${func.line} (inferred)` : `${func.filePath}:${func.line}`,
      isPrimaryKey: false,
      isNotNull: true,
      id: func.id,
      filePath: func.filePath,
      line: func.line,
      callSites: func.callSites,
      isPlaceholder: func.isPlaceholder
    }));

    tables.push({
      id: packageName,
      name: packageName.split('/').pop() || packageName, // Use last part of package path
      fullName: packageName,
      position,
      columns,
      type: 'package',
      isMainPackage: isMainPackage
    });

    // Create relationships for function calls - each function can be called by multiple callers
    functions.forEach(func => {
      func.callSites.forEach((callSite, callIndex) => {
        const callerId = callSite.callerId;
        if (callerId && allFunctions.has(callerId)) {
          const callerFunc = allFunctions.get(callerId);
          const callerPackage = callerFunc.package;
          
          // Create relationship from caller to callee (who calls whom)
          // Always create relationships to show the full call graph
          relationships.push({
            id: `${callerId}_calls_${func.id}_${callIndex}`,
            fromTable: callerPackage,
            fromColumn: callerFunc.name,
            toTable: packageName,
            toColumn: func.name,
            type: 'function-call',
            metadata: {
              callerFile: callerFunc.filePath,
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
      type: 'code-analysis',
      totalFunctions: analysisData.length,
      totalPackages: packageGroups.size,
      totalRelationships: relationships.length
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