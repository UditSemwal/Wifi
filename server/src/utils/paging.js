export const PAGE_SIZE = 30;

// First and last row number for a Supabase .range() call.
export const pageRange = (page) => [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1];

// Supabase returns at most 1000 rows per request, so exports read in batches.
export async function readAll(fetchBatch, size = 1000) {
  const rows = [];
  for (let from = 0; ; from += size) {
    const batch = await fetchBatch(from, from + size - 1);
    rows.push(...batch);
    if (batch.length < size) return rows;
  }
}
