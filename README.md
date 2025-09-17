# React Table Schema Visualizer

A pure React-based application for visualizing database table schemas with interactive node connections, built without any external visualization libraries.

## 🚀 Features

- **Interactive Node Visualization**: Drag and drop table/package nodes around the canvas
- **Dual Visualization Modes**: 
  - **Database Schema**: Traditional table relationships with foreign keys
  - **Code Analysis**: Function call dependencies between packages/files
- **Relationship Mapping**: Visual connections showing relationships and function calls
- **Zoom & Pan**: Navigate large schemas with smooth zooming and panning
- **Multiple Data Sources**: Load database schemas, code analysis data, or custom JSON
- **Auto-transformation**: Automatically converts code analysis JSON into visual nodes
- **JSON Import/Export**: Import from files or paste custom data, export current state
- **No External Dependencies**: Built entirely with React and native web APIs
- **Responsive Design**: Works on desktop and mobile devices

## 📊 Schema Structure

The application expects JSON data in the following format:

```json
{
  "tables": [
    {
      "id": "unique_table_id",
      "name": "table_name",
      "position": { "x": 100, "y": 100 },
      "columns": [
        {
          "name": "column_name",
          "type": "DATA_TYPE",
          "isPrimaryKey": true,
          "isNotNull": true
        }
      ]
    }
  ],
  "relationships": [
    {
      "id": "unique_relationship_id",
      "fromTable": "source_table_id",
      "fromColumn": "source_column",
      "toTable": "target_table_id",
      "toColumn": "target_column",
      "type": "one-to-many"
    }
  ]
}
```

### Database Relationship Types

- `one-to-one`: 1:1 relationships (red line)
- `one-to-many`: 1:N relationships (blue line)
- `many-to-many`: N:M relationships (purple dashed line)

## 📊 Code Analysis Structure

The application also supports code analysis data in this format:

```json
[
  {
    "definition": {
      "id": "package/path.FunctionName",
      "name": "FunctionName",
      "package": "package/path",
      "filePath": "internal/handlers/handler.go",
      "line": 12
    },
    "callSites": [
      {
        "filePath": "internal/routes/routes.go",
        "line": 18,
        "callerId": "package/path.CallerFunction"
      }
    ]
  }
]
```

### Code Analysis Visualization

- **Package View**: Groups functions by Go packages
- **File View**: Groups functions by source files
- **Function Calls**: Orange dashed lines showing call relationships
- **Call Sites**: Blue badges showing number of places a function is called

## 🛠️ Installation & Setup

1. **Clone or create the project directory**:
   ```bash
   mkdir react-table-visualizer
   cd react-table-visualizer
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start development server**:
   ```bash
   npm start
   ```

4. **Open your browser** to `http://localhost:3000`

## 🎯 Usage

### Loading Data

#### Database Schemas
1. **Sample DB**: Click "Sample DB" to load a basic blog database example
2. **Complex DB**: Click "Complex DB" to load an organizational structure example

#### Code Analysis
3. **Code Analysis**: Click "Code Analysis" to load the provided full-analysis.json
4. **Load Analysis**: Click "Load Analysis" to upload your own code analysis JSON file

#### Custom Data
5. **Custom JSON**: Click "Custom JSON" to paste or edit any JSON data (auto-detects format)
6. **Load File**: Click "Load File" to import any JSON file from your computer

### Interacting with the Canvas

- **Drag Nodes**: Click and drag table nodes to reposition them
- **Pan Canvas**: Click and drag on empty space to pan the view
- **Zoom**: Use mouse wheel to zoom in/out
- **Reset View**: Click "Reset View" to return to default position and zoom
- **Fit to View**: Click "Fit to View" to automatically frame all tables

### Exporting Schemas

Click the "Export" button to download the current schema as a JSON file, including any positional changes you've made.

## 📁 Project Structure

```
src/
├── components/
│   ├── Canvas.js          # Main canvas component with zoom/pan
│   ├── Canvas.css         # Canvas styling
│   ├── Node.js            # Individual table node component
│   ├── Node.css           # Node styling
│   └── ConnectionLine.js  # SVG connection lines between nodes
├── sampleData.js          # Sample schema data
├── App.js                 # Main application component
├── App.css               # Application styling
└── index.js              # Application entry point
```

## 🔧 Technical Implementation

### Core Technologies
- **React 18**: Component-based UI framework
- **Webpack 5**: Module bundling and development server
- **Babel**: JavaScript compilation and JSX support
- **SVG**: Vector graphics for connection lines
- **CSS3**: Styling with flexbox, grid, and transforms

### Key Features Implementation

#### Drag and Drop
- Native mouse events (`mousedown`, `mousemove`, `mouseup`)
- Position tracking with offset calculations
- Real-time position updates during drag operations

#### Canvas Navigation
- Pan: Transform-based positioning with mouse event handling
- Zoom: CSS transform scale with mouse wheel events
- Smooth animations using CSS transitions

#### Connection Lines
- SVG path generation with Bézier curves
- Dynamic positioning based on node positions
- Relationship type visualization with different line styles

#### State Management
- React useState for component state
- Props for parent-child communication
- Callback functions for state updates

## 🎨 Customization

### Styling
All components use CSS classes that can be easily customized:
- `.node`: Table node styling
- `.connection-line`: Relationship line styling
- `.canvas`: Main canvas area
- `.app-header`: Application header

### Schema Extensions
You can extend the schema format to include:
- Column constraints and indexes
- Table metadata and descriptions
- Custom relationship properties
- Visual styling preferences

## 🚀 Performance Considerations

- **Efficient Rendering**: Only re-renders components when necessary
- **Event Optimization**: Debounced mouse events during drag operations
- **Memory Management**: Proper cleanup of event listeners
- **SVG Optimization**: Minimal DOM manipulation for connection lines

## 📱 Browser Support

- **Modern Browsers**: Chrome, Firefox, Safari, Edge (latest versions)
- **Mobile**: iOS Safari, Chrome Mobile
- **Features Used**: ES6+, SVG, CSS Transforms, Mouse/Touch Events

## 🤝 Contributing

This is a standalone project built without external dependencies. To contribute:

1. Fork the repository
2. Create your feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - feel free to use this project for learning, personal, or commercial purposes.

## 🔍 Example Use Cases

- **Database Design**: Visualize and plan database schemas
- **API Documentation**: Show data relationships in REST APIs
- **System Architecture**: Display component relationships
- **Educational Tool**: Teach database design concepts
- **Migration Planning**: Visualize schema changes

---

Built with ❤️ using pure React and modern web standards.