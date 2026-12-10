function DataTable({ columns, rows, rowKey }) {
  return (
    <table>
      <thead>
        <tr>
          {columns.map((c) => <th key={c.header}>{c.header}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={rowKey(row)}>
            {columns.map((c) => <td key={c.header}>{c.render(row)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default DataTable;