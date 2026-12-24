const toDateKey = (date) => {
  if (!date) return "NO_EXPIRY";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "NO_EXPIRY";
  return d.toISOString().split("T")[0];
};

const normalizeExpiry = (val) => {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * Keeps `item.expiryDate` pointing at the soonest-expiring active batch
 * so existing views and Expired Items tabs always reflect the next batch due.
 */
const syncItemExpiryFromBatches = (item) => {
  if (!Array.isArray(item.batches) || item.batches.length === 0) return;

  const activeDated = item.batches
    .filter((b) => Number(b.quantity) > 0 && b.expiryDate)
    .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));

  if (activeDated.length > 0) {
    item.expiryDate = activeDated[0].expiryDate;
  }
};

/**
 * Adds incoming stock as a batch (preserving any pre-existing legacy stock
 * under its original expiry date) and updates `currentStock` + earliest `expiryDate`.
 */
const addBatchToItem = (item, { quantity, expiryDate, purchasePrice = 0, purchaseNo = "" }) => {
  const qty = Number(quantity) || 0;
  if (qty <= 0) return;

  if (!Array.isArray(item.batches)) {
    item.batches = [];
  }

  // Seed pre-existing stock before introducing the first batch so its expiry isn't lost.
  if (item.batches.length === 0 && Number(item.currentStock) > 0) {
    item.batches.push({
      quantity: Number(item.currentStock),
      expiryDate: normalizeExpiry(item.expiryDate),
      purchasePrice: Number(item.purchasePrice) || 0,
      purchaseNo: "OPENING",
      stockInDate: item.stockInDate || item.createdAt || new Date(),
    });
  }

  const parsedExpiry = normalizeExpiry(expiryDate);
  const targetKey = toDateKey(parsedExpiry);

  const existingBatch = item.batches.find(
    (b) => toDateKey(b.expiryDate) === targetKey && Number(b.quantity) > 0
  );

  if (existingBatch) {
    existingBatch.quantity = Number(existingBatch.quantity) + qty;
    if (purchasePrice > 0) existingBatch.purchasePrice = purchasePrice;
    existingBatch.stockInDate = new Date();
  } else {
    item.batches.push({
      quantity: qty,
      expiryDate: parsedExpiry,
      purchasePrice: Number(purchasePrice) || 0,
      purchaseNo: purchaseNo || "",
      stockInDate: new Date(),
    });
  }

  item.currentStock = Number(item.currentStock || 0) + qty;
  item.stockInDate = new Date();
  if (purchasePrice > 0) item.purchasePrice = purchasePrice;
  syncItemExpiryFromBatches(item);
};

/**
 * Deducts `quantity` from `item.batches` using FEFO (earliest expiry first,
 * undated batches last), removes depleted batches, and syncs `currentStock` / `expiryDate`.
 */
const deductStockFEFO = (item, quantity) => {
  const qty = Number(quantity) || 0;
  if (qty <= 0) return;

  if (Array.isArray(item.batches) && item.batches.length > 0) {
    const sorted = [...item.batches].sort((a, b) => {
      if (a.expiryDate && b.expiryDate) {
        return new Date(a.expiryDate) - new Date(b.expiryDate);
      }
      if (a.expiryDate) return -1;
      if (b.expiryDate) return 1;
      return new Date(a.stockInDate || 0) - new Date(b.stockInDate || 0);
    });

    let remaining = qty;
    for (const batch of sorted) {
      if (remaining <= 0) break;
      const available = Number(batch.quantity) || 0;
      if (available <= 0) continue;
      const take = Math.min(available, remaining);
      batch.quantity = available - take;
      remaining -= take;
    }

    item.batches = sorted.filter((b) => Number(b.quantity) > 0);
    syncItemExpiryFromBatches(item);
  }

  item.currentStock = Math.max(0, Number(item.currentStock || 0) - qty);
};

/**
 * Reverses a previously added purchase line from `item.batches` & `item.currentStock`
 * (matching the same expiry date first, falling back to remaining batches).
 */
const reverseBatchFromItem = (item, { quantity, expiryDate }) => {
  const qty = Number(quantity) || 0;
  if (qty <= 0) return;

  if (Number(item.currentStock || 0) < qty) {
    throw new Error(
      `Cannot edit/delete: ${item.itemName} only has ${item.currentStock || 0} left in stock (needs ${qty})`
    );
  }

  if (Array.isArray(item.batches) && item.batches.length > 0) {
    const targetKey = toDateKey(normalizeExpiry(expiryDate));
    let remaining = qty;

    // 1. Deduct from batch with matching expiry date first
    for (const batch of item.batches) {
      if (remaining <= 0) break;
      if (toDateKey(batch.expiryDate) !== targetKey) continue;
      const available = Number(batch.quantity) || 0;
      if (available <= 0) continue;
      const take = Math.min(available, remaining);
      batch.quantity = available - take;
      remaining -= take;
    }

    // 2. Fallback to any remaining batches if needed
    for (const batch of item.batches) {
      if (remaining <= 0) break;
      const available = Number(batch.quantity) || 0;
      if (available <= 0) continue;
      const take = Math.min(available, remaining);
      batch.quantity = available - take;
      remaining -= take;
    }

    item.batches = item.batches.filter((b) => Number(b.quantity) > 0);
    syncItemExpiryFromBatches(item);
  }

  item.currentStock = Math.max(0, Number(item.currentStock || 0) - qty);
};

module.exports = {
  syncItemExpiryFromBatches,
  addBatchToItem,
  deductStockFEFO,
  reverseBatchFromItem,
};
