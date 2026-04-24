export interface FilterableTableOption {
  label: string;
  value: string;
}

export interface FilterableTableColumn {
  key: string;
  label: string;
  type?: "text" | "select";
  options?: FilterableTableOption[];
  filterable?: boolean;
  render?: (value: unknown, row: FilterableTableRow) => React.ReactNode;
}

export interface FilterableTableRow {
  [key: string]:
    | string
    | number
    | boolean
    | React.ReactNode
    | null
    | undefined
    | object;
  __raw?: object;
}

export interface FilterableTableProps {
  columns: FilterableTableColumn[];
  data: FilterableTableRow[];
  filters: Record<string, string>;
  loading: boolean;
  error: string | null;
  onFilterChange: (key: string, value: string) => void;

  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export default function FilterableTable({
  columns,
  data,
  filters,
  loading,
  error,
  onFilterChange,
  page,
  pageSize,
  total,
  onPageChange,
}: FilterableTableProps) {
  const totalPages = Math.ceil(total / pageSize);

  const start = total === 0 ? 0 : page * pageSize + 1;
  const end = Math.min((page + 1) * pageSize, total);

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-white/[0.05]">
        <thead className="bg-gray-50 dark:bg-white/[0.03]">
          <tr>
            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300">
              #
            </th>

            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300"
              >
                {col.label}
              </th>
            ))}
          </tr>

          <tr>
            <th className="px-4 py-0.5 text-center">
              <div className="h-8" />
            </th>

            {columns.map((col) => (
              <th key={col.key} className="px-4 py-0.5 text-center">
                {col.filterable ? (
                  col.type === "select" ? (
                    <select
                      value={filters[col.key] ?? ""}
                      onChange={(e) => onFilterChange(col.key, e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-white/[0.1] dark:bg-gray-900 dark:text-gray-300"
                    >
                      <option value="">All</option>
                      {col.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder={`${col.label}`}
                      value={filters[col.key] ?? ""}
                      onChange={(e) => onFilterChange(col.key, e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-white/[0.1] dark:bg-gray-900 dark:text-gray-300"
                    />
                  )
                ) : (
                  <div className="h-8" />
                )}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
          {loading && (
            <tr>
              <td colSpan={columns.length + 1} className="px-4 py-6 text-center text-sm text-gray-400">
                Loading...
              </td>
            </tr>
          )}

          {!loading && error && (
            <tr>
              <td colSpan={columns.length + 1} className="px-4 py-6 text-center text-sm text-red-500">
                Error: {error}
              </td>
            </tr>
          )}

          {!loading && !error && data.length === 0 && (
            <tr>
              <td colSpan={columns.length + 1} className="px-4 py-6 text-center text-sm text-gray-400">
                No results found.
              </td>
            </tr>
          )}

          {!loading &&
            !error &&
            data.map((row, rowIndex) => {
              const rowNumber = page * pageSize + rowIndex + 1;

              return (
                <tr
                  key={rowIndex}
                  className="transition-colors odd:bg-white even:bg-gray-100 hover:bg-gray-200 dark:odd:bg-transparent dark:even:bg-white/[0.06] dark:hover:bg-white/[0.12]"
                >
                  <td className="px-4 py-3 text-sm text-center text-gray-700 dark:text-gray-300">
                    {rowNumber}
                  </td>

                  {columns.map((col) => {
                    const value: unknown = row[col.key];

                    const content = col.render
                      ? col.render(value, row)
                      : (value as React.ReactNode);

                    return (
                      <td
                        key={col.key}
                        className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300"
                      >
                        {content}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
        </tbody>
      </table>

      <div className="flex items-center justify-between px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
        <div>
          Showing {start}–{end} of {total}
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={page === 0}
            onClick={() => onPageChange(page - 1)}
            className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-white/[0.05]"
          >
            Prev
          </button>

          <span>
            Page {page + 1} / {totalPages || 1}
          </span>

          <button
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-white/[0.05]"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
