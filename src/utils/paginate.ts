// Keep a deterministic secondary sort when paging by a non-unique column.
export async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = []
  const size = 500
  while (true) {
    const { data, error } = await page(rows.length, rows.length + size - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < size) return rows
  }
}
