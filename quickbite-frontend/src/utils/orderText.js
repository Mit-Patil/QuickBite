export function itemsSummary(order) {
  return order.items
    .map((item) => `${item.quantity} × ${item.itemName}${item.variantName ? ` (${item.variantName})` : ''}`)
    .join(', ');
}