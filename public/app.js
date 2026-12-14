const menuList = document.getElementById("menuList");
const billOutput = document.getElementById("billOutput");
const message = document.getElementById("message");
let menu = [];

async function loadMenu() {
  try {
    const response = await fetch("/api/menu");
    menu = await response.json();
    menuList.innerHTML = menu.map(item => `
      <div class="menu-row">
        <span>${item.name} ₹${item.price}</span>
        <input type="number" min="0" max="99" value="0" id="qty-${item.id}" aria-label="${item.name} quantity">
      </div>
    `).join("");
  } catch {
    message.textContent = "Could not load menu. Please refresh the page.";
  }
}

function money(value) {
  return `₹${Number(value).toFixed(2)}`;
}

async function generateBill() {
  message.textContent = "";
  const studentName = document.getElementById("studentName").value.trim();
  const items = menu.map(item => ({
    id: item.id,
    quantity: Number(document.getElementById(`qty-${item.id}`).value)
  }));

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentName, items })
    });
    const result = await response.json();
    if (!response.ok) {
      message.textContent = result.message || "Unable to generate bill";
      return;
    }

    const order = result.order;
    billOutput.className = "bill";
    billOutput.innerHTML = `
      <h2>Bill ${order.id}</h2>
      <div class="customer">${escapeHtml(order.studentName)}</div>
      ${order.items.map(item => `
        <div class="bill-line">
          <span>${escapeHtml(item.name)} × ${item.quantity}</span>
          <span>${money(item.amount)}</span>
        </div>
      `).join("")}
      <div class="bill-line muted"><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
      <div class="bill-line muted"><span>GST 5%</span><span>${money(order.gst)}</span></div>
      <div class="bill-line total"><span>Total</span><span>${money(order.total)}</span></div>
      <div class="saved">✓ Order saved successfully</div>
      <button class="new-order" id="newOrderBtn">New order</button>
    `;
    document.getElementById("newOrderBtn").addEventListener("click", () => {
      menu.forEach(item => document.getElementById(`qty-${item.id}`).value = 0);
      billOutput.className = "empty";
      billOutput.innerHTML = "<h2>Your bill will appear here</h2><p>Select food items and click Generate bill.</p>";
    });
  } catch {
    message.textContent = "Server connection failed. Is the Node.js server running?";
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

document.getElementById("generateBtn").addEventListener("click", generateBill);
loadMenu();
