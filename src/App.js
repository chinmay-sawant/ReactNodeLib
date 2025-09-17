import React, { useState, useRef } from 'react';
import Canvas from './components/Canvas';
import { sampleTableSchema, complexTableSchema } from './sampleData';
import { transformCodeAnalysisToSchema, transformFileAnalysisToSchema, getAnalysisStats } from './utils/codeAnalysisTransformer';
import './App.css';

const App = () => {
  const [currentSchema, setCurrentSchema] = useState(sampleTableSchema);
  const [jsonInput, setJsonInput] = useState('');
  const [showJsonEditor, setShowJsonEditor] = useState(false);
  const [error, setError] = useState('');
  const [analysisMode, setAnalysisMode] = useState('database'); // 'database', 'package', 'file'
  const fileInputRef = useRef(null);
  const codeAnalysisInputRef = useRef(null);

  // Handle schema change from canvas
  const handleSchemaUpdate = (updatedSchema) => {
    setCurrentSchema(updatedSchema);
  };

  // Load predefined schemas
  const loadSampleSchema = () => {
    setCurrentSchema(sampleTableSchema);
    setError('');
    setShowJsonEditor(false);
  };

  const loadComplexSchema = () => {
    setCurrentSchema(complexTableSchema);
    setError('');
    setShowJsonEditor(false);
  };

  // Handle JSON input
  const handleJsonSubmit = () => {
    try {
      const parsedData = JSON.parse(jsonInput);
      
      // Check if this is code analysis data (array with definition/callSites structure)
      if (Array.isArray(parsedData) && parsedData.length > 0 && parsedData[0].definition) {
        handleCodeAnalysisData(parsedData);
        return;
      }
      
      // Validate as database schema structure
      if (!parsedData.tables || !Array.isArray(parsedData.tables)) {
        throw new Error('Schema must have a "tables" array or be a code analysis array');
      }
      
      if (!parsedData.relationships || !Array.isArray(parsedData.relationships)) {
        throw new Error('Schema must have a "relationships" array');
      }

      // Validate each table
      parsedData.tables.forEach((table, index) => {
        if (!table.id || !table.name || !table.columns || !table.position) {
          throw new Error(`Table at index ${index} is missing required fields (id, name, columns, position)`);
        }
        
        if (!Array.isArray(table.columns)) {
          throw new Error(`Table "${table.name}" columns must be an array`);
        }
      });

      setCurrentSchema(parsedData);
      setAnalysisMode('database');
      setError('');
      setShowJsonEditor(false);
    } catch (err) {
      setError(`Invalid JSON: ${err.message}`);
    }
  };

  // Handle code analysis data
  const handleCodeAnalysisData = (analysisData, mode = 'package') => {
    try {
      const stats = getAnalysisStats(analysisData);
      console.log('Loading code analysis - Stats:', getAnalysisStats(analysisData));

      let transformedSchema;
      if (mode === 'package') {
        transformedSchema = transformCodeAnalysisToSchema(analysisData);
        setAnalysisMode('package');
      } else {
        transformedSchema = transformFileAnalysisToSchema(analysisData);
        setAnalysisMode('file');
      }

      console.log('Code analysis loaded:', transformedSchema.tables.length, 'packages,', transformedSchema.relationships.length, 'connections');

      setCurrentSchema(transformedSchema);
      setError('');
      setShowJsonEditor(false);
    } catch (err) {
      console.error('Error processing code analysis:', err);
      setError(`Error processing code analysis: ${err.message}`);
    }
  };

  // Handle file upload
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsedData = JSON.parse(e.target.result);
        
        // Check if this is code analysis data
        if (Array.isArray(parsedData) && parsedData.length > 0 && parsedData[0].definition) {
          handleCodeAnalysisData(parsedData);
        } else {
          setCurrentSchema(parsedData);
          setAnalysisMode('database');
        }
        
        setError('');
        setShowJsonEditor(false);
      } catch (err) {
        setError(`Error reading file: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  // Handle code analysis file upload
  const handleCodeAnalysisUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const analysisData = JSON.parse(e.target.result);
        handleCodeAnalysisData(analysisData, 'package');
      } catch (err) {
        setError(`Error reading code analysis file: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  // Load the provided full-analysis.json file
  const loadProvidedAnalysis = async () => {
    try {
      const response = await fetch('/full-analysis.json');
      const analysisData = await response.json();
      handleCodeAnalysisData(analysisData, 'package');
    } catch (err) {
      setError(`Error loading provided analysis: ${err.message}`);
    }
  };

  // Switch between package and file view for code analysis
  const switchAnalysisView = (mode) => {
    if (currentSchema.metadata?.type && currentSchema.metadata.type.includes('analysis')) {
      // Re-process the original data if available
      setAnalysisMode(mode);
      // Note: In a real app, you'd store the original analysis data
      // For now, we'll just update the mode
    }
  };

  // Export current schema
  const exportSchema = () => {
    const dataStr = JSON.stringify(currentSchema, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = 'table-schema.json';
    link.click();
    
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">
          📊 React Table Schema Visualizer
        </h1>
        
        <div className="app-controls">
          <button onClick={loadSampleSchema} className="control-btn">
            📝 Sample DB
          </button>
          
          <button onClick={loadComplexSchema} className="control-btn">
            🏢 Complex DB
          </button>
          
          <button onClick={loadProvidedAnalysis} className="control-btn">
            🔍 Code Analysis
          </button>
          
          <button 
            onClick={() => codeAnalysisInputRef.current?.click()} 
            className="control-btn"
          >
            📊 Load Analysis
          </button>
          
          <button 
            onClick={() => setShowJsonEditor(!showJsonEditor)} 
            className="control-btn"
          >
            ⚙️ Custom JSON
          </button>
          
          <button 
            onClick={() => fileInputRef.current?.click()} 
            className="control-btn"
          >
            📁 Load File
          </button>
          
          <button onClick={exportSchema} className="control-btn">
            💾 Export
          </button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
        
        <input
          ref={codeAnalysisInputRef}
          type="file"
          accept=".json"
          onChange={handleCodeAnalysisUpload}
          style={{ display: 'none' }}
        />
      </header>

      {showJsonEditor && (
        <div className="json-editor">
          <div className="json-editor-header">
            <h3>JSON Schema Editor</h3>
            <button 
              onClick={() => setShowJsonEditor(false)}
              className="close-btn"
            >
              ✕
            </button>
          </div>
          
          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={JSON.stringify(sampleTableSchema, null, 2)}
            className="json-textarea"
          />
          
          {error && <div className="error-message">{error}</div>}
          
          <div className="json-editor-actions">
            <button onClick={handleJsonSubmit} className="submit-btn">
              ✅ Apply Schema
            </button>
            <button 
              onClick={() => setJsonInput(JSON.stringify(currentSchema, null, 2))}
              className="load-current-btn"
            >
              📋 Load Current
            </button>
          </div>
        </div>
      )}

      <main className="app-main">
        <Canvas 
          schema={currentSchema}
          onSchemaUpdate={handleSchemaUpdate}
        />
      </main>

      <footer className="app-footer">
        <div className="schema-info">
          {analysisMode === 'database' ? (
            <>
              <span>📋 {currentSchema?.tables?.length || 0} Tables</span>
              <span>🔗 {currentSchema?.relationships?.length || 0} Relations</span>
            </>
          ) : (
            <>
              <span>
                {analysisMode === 'package' ? '📦' : '📄'} {currentSchema?.tables?.length || 0} {analysisMode === 'package' ? 'Packages' : 'Files'}
              </span>
              <span>⚡ {currentSchema?.metadata?.totalFunctions || 0} Functions</span>
              <span>🔗 {currentSchema?.relationships?.length || 0} Calls</span>
            </>
          )}
          {currentSchema?.metadata?.type && (
            <span className="analysis-type">
              {currentSchema.metadata.type.includes('code') ? '🔍 Code Analysis' : '🗃️ Database Schema'}
            </span>
          )}
        </div>
        
        <div className="app-info">
          Built with React • No External Libraries • Drag & Drop • Zoom & Pan
        </div>
      </footer>
    </div>
  );
};

export default App;