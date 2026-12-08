function addToCart(productId, quantityToAdd = 1) {
  if (!Number.isInteger(quantityToAdd) || quantityToAdd < 1) {
    return { ok: false, message: "Please choose a quantity of at least 1." };
  }

  const product = products.find((p) => p.id === productId);
  if (!product) {
    return { ok: false, message: "This product could not be found." };
  }

  if (product.stock < 1) {
    return { ok: false, message: `${product.name} is out of stock.` };
  }

  const existingItem = state.cart.find((item) => item.id === productId);
  const currentQuantity = existingItem ? existingItem.quantity : 0;
  const newQuantity = currentQuantity + quantityToAdd;

  if (newQuantity > product.stock) {
    const remaining = product.stock - currentQuantity;
    if (remaining > 0) {
      return { ok: false, message: `Only ${remaining} more ${product.name} can be added.` };
    }
    return { ok: false, message: `You already have the maximum available (${product.stock}).` };
  }

  if (existingItem) {
    existingItem.quantity = newQuantity;
  } else {
    state.cart.push({ id: productId, quantity: newQuantity });
  }

  return { ok: true, message: "Added to cart ✓", quantity: newQuantity };
}