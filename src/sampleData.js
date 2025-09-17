// Sample table schema data with relationships
export const sampleTableSchema = {
  tables: [
    {
      id: 'users',
      name: 'users',
      position: { x: 100, y: 100 },
      columns: [
        { name: 'id', type: 'INTEGER', isPrimaryKey: true, isNotNull: true },
        { name: 'username', type: 'VARCHAR(50)', isPrimaryKey: false, isNotNull: true },
        { name: 'email', type: 'VARCHAR(100)', isPrimaryKey: false, isNotNull: true },
        { name: 'created_at', type: 'TIMESTAMP', isPrimaryKey: false, isNotNull: true },
        { name: 'updated_at', type: 'TIMESTAMP', isPrimaryKey: false, isNotNull: false }
      ]
    },
    {
      id: 'posts',
      name: 'posts',
      position: { x: 400, y: 150 },
      columns: [
        { name: 'id', type: 'INTEGER', isPrimaryKey: true, isNotNull: true },
        { name: 'user_id', type: 'INTEGER', isPrimaryKey: false, isNotNull: true },
        { name: 'title', type: 'VARCHAR(200)', isPrimaryKey: false, isNotNull: true },
        { name: 'content', type: 'TEXT', isPrimaryKey: false, isNotNull: false },
        { name: 'status', type: 'VARCHAR(20)', isPrimaryKey: false, isNotNull: true },
        { name: 'created_at', type: 'TIMESTAMP', isPrimaryKey: false, isNotNull: true }
      ]
    },
    {
      id: 'comments',
      name: 'comments',
      position: { x: 700, y: 300 },
      columns: [
        { name: 'id', type: 'INTEGER', isPrimaryKey: true, isNotNull: true },
        { name: 'post_id', type: 'INTEGER', isPrimaryKey: false, isNotNull: true },
        { name: 'user_id', type: 'INTEGER', isPrimaryKey: false, isNotNull: true },
        { name: 'content', type: 'TEXT', isPrimaryKey: false, isNotNull: true },
        { name: 'created_at', type: 'TIMESTAMP', isPrimaryKey: false, isNotNull: true }
      ]
    }
  ],
  relationships: [
    {
      id: 'users_posts',
      fromTable: 'users',
      fromColumn: 'id',
      toTable: 'posts',
      toColumn: 'user_id',
      type: 'one-to-many'
    },
    {
      id: 'posts_comments',
      fromTable: 'posts',
      fromColumn: 'id',
      toTable: 'comments',
      toColumn: 'post_id',
      type: 'one-to-many'
    },
    {
      id: 'users_comments',
      fromTable: 'users',
      fromColumn: 'id',
      toTable: 'comments',
      toColumn: 'user_id',
      type: 'one-to-many'
    }
  ]
};

// Alternative sample with deeper relationships
export const complexTableSchema = {
  tables: [
    {
      id: 'organizations',
      name: 'organizations',
      position: { x: 50, y: 50 },
      columns: [
        { name: 'id', type: 'INTEGER', isPrimaryKey: true, isNotNull: true },
        { name: 'name', type: 'VARCHAR(100)', isPrimaryKey: false, isNotNull: true },
        { name: 'type', type: 'VARCHAR(50)', isPrimaryKey: false, isNotNull: true }
      ]
    },
    {
      id: 'departments',
      name: 'departments',
      position: { x: 300, y: 100 },
      columns: [
        { name: 'id', type: 'INTEGER', isPrimaryKey: true, isNotNull: true },
        { name: 'organization_id', type: 'INTEGER', isPrimaryKey: false, isNotNull: true },
        { name: 'name', type: 'VARCHAR(100)', isPrimaryKey: false, isNotNull: true },
        { name: 'budget', type: 'DECIMAL(12,2)', isPrimaryKey: false, isNotNull: false }
      ]
    },
    {
      id: 'employees',
      name: 'employees',
      position: { x: 600, y: 200 },
      columns: [
        { name: 'id', type: 'INTEGER', isPrimaryKey: true, isNotNull: true },
        { name: 'department_id', type: 'INTEGER', isPrimaryKey: false, isNotNull: true },
        { name: 'manager_id', type: 'INTEGER', isPrimaryKey: false, isNotNull: false },
        { name: 'first_name', type: 'VARCHAR(50)', isPrimaryKey: false, isNotNull: true },
        { name: 'last_name', type: 'VARCHAR(50)', isPrimaryKey: false, isNotNull: true },
        { name: 'email', type: 'VARCHAR(100)', isPrimaryKey: false, isNotNull: true },
        { name: 'salary', type: 'DECIMAL(10,2)', isPrimaryKey: false, isNotNull: false }
      ]
    }
  ],
  relationships: [
    {
      id: 'org_departments',
      fromTable: 'organizations',
      fromColumn: 'id',
      toTable: 'departments',
      toColumn: 'organization_id',
      type: 'one-to-many'
    },
    {
      id: 'dept_employees',
      fromTable: 'departments',
      fromColumn: 'id',
      toTable: 'employees',
      toColumn: 'department_id',
      type: 'one-to-many'
    },
    {
      id: 'employee_manager',
      fromTable: 'employees',
      fromColumn: 'id',
      toTable: 'employees',
      toColumn: 'manager_id',
      type: 'one-to-many'
    }
  ]
};