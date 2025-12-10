
// ==========================
// CONFIG & GLOBAL STATE
// ==========================
const LS_KEY_CUSTOMERS = "ng_customers";
const LS_KEY_CONTAINERS = "ng_containers";
const LS_KEY_INVOICES = "ng_invoices";
const LS_KEY_LOGGED_IN = "ng_isLoggedIn";

let customers = [];
let containers = [];
let invoices = [];

// DEMO LOGIN CREDENTIALS (as requested)
// username: yaugarbi@gmail.com
// password: admin123
const ADMIN_EMAIL = "yaugarbi@gmail.com";
const ADMIN_PASSWORD = "admin123";

// ==========================
// UTILS
// ==========================
function showToast(message) {
  const toast = document.getElementById("toast");
  const msg = document.getElementById("toastMsg");
  msg.textContent = message;
  toast.style.display = "inline-flex";
  setTimeout(() => {
    toast.style.display = "none";
  }, 2000);
}

function openModal(title, bodyHtml) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML = bodyHtml;
  document.getElementById("modalOverlay").style.display = "flex";
}

function closeModal() {
  document.getElementById("modalOverlay").style.display = "none";
  document.getElementById("modalBody").innerHTML = "";
}

function formatMoney(amount) {
  const num = Number(amount || 0);
  return num.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function generateCustomerId() {
  const ids = customers.map(c => c.id);
  const max = ids.length ? Math.max(...ids) : 0;
  return max + 1;
}

function generateContainerNumber() {
  const ids = containers.map(c => c.id);
  const next = (ids.length ? Math.max(...ids) : 0) + 1;
  return "CNT-" + String(next).padStart(3, "0");
}

function generateInvoiceNumber() {
  const ids = invoices.map(i => i.id);
  const next = (ids.length ? Math.max(...ids) : 0) + 1;
  return "PINV-" + String(next).padStart(4, "0");
}

function saveAll() {
  localStorage.setItem(LS_KEY_CUSTOMERS, JSON.stringify(customers));
  localStorage.setItem(LS_KEY_CONTAINERS, JSON.stringify(containers));
  localStorage.setItem(LS_KEY_INVOICES, JSON.stringify(invoices));
  renderAll();
}

function loadAll() {
  try {
    customers = JSON.parse(localStorage.getItem(LS_KEY_CUSTOMERS)) || [];
    containers = JSON.parse(localStorage.getItem(LS_KEY_CONTAINERS)) || [];
    invoices = JSON.parse(localStorage.getItem(LS_KEY_INVOICES)) || [];
  } catch (e) {
    customers = [];
    containers = [];
    invoices = [];
  }
}

// Recompute container totals from customers
function recomputeContainerTotals() {
  containers.forEach(c => {
    // Get all customers linked to this container
    const custs = customers.filter(cu => cu.containerId === c.id);

    // Sum up total paid by all customers
    let paid = 0;
    custs.forEach(cu => {
      paid += Number(cu.amountPaid || 0);
    });

    // Use the manually entered container main balance
    const main = Number(c.mainBalance || 0);

    // Store total paid
    c.paidTotal = paid;

    // Compute remaining balance
    let outstanding = main - paid;
    if (outstanding < 0) outstanding = 0; // prevent negative totals

    c.outstandingTotal = outstanding;
  });
}


// ==========================
// LOGIN / LOGOUT
// ==========================
const loginView = document.getElementById("loginView");
const appRoot = document.getElementById("appRoot");

function showApp() {
  loginView.style.display = "none";
  appRoot.style.display = "block";
}

function showLogin() {
  loginView.style.display = "flex";
  appRoot.style.display = "none";
}

document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    localStorage.setItem(LS_KEY_LOGGED_IN, "true");
    showToast("Login successful");
    showApp();
    renderAll();
  } else {
    showToast("Invalid credentials");
  }
});

document.getElementById("logoutBtn").addEventListener("click", function () {
  // === Create overlay container ===
  const overlay = document.createElement("div");
  overlay.style.position = "fixed";
  overlay.style.inset = "0";
  overlay.style.background = "rgba(0, 0, 0, 0.45)";
  overlay.style.display = "flex";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "center";
  overlay.style.zIndex = "2000";
  overlay.style.animation = "fadeIn 0.25s ease";

  // === Create confirmation box ===
  const box = document.createElement("div");
  box.style.background = "#fff";
  box.style.borderRadius = "10px";
  box.style.padding = "1.4rem";
  box.style.width = "90%";
  box.style.maxWidth = "360px";
  box.style.textAlign = "center";
  box.style.boxShadow = "0 10px 25px rgba(0,0,0,0.2)";
  box.style.animation = "scaleIn 0.25s ease";

  box.innerHTML = `
    <h3 style="margin: 0 0 0.8rem; color: var(--text);">Confirm Logout</h3>
    <p style="font-size: 0.9rem; color: #444;">Are you sure you want to log out?</p>
    <div style="margin-top: 1rem; display: flex; justify-content: center; gap: 0.6rem;">
      <button id="cancelLogoutBtn" class="btn btn-ghost">Cancel</button>
      <button id="confirmLogoutBtn" class="btn btn-danger">Log Out</button>
    </div>
  `;

  overlay.appendChild(box);
  document.body.appendChild(overlay);

  // === Add simple animation keyframes ===
  const style = document.createElement("style");
  style.textContent = `
    @keyframes fadeIn { from {opacity: 0;} to {opacity: 1;} }
    @keyframes scaleIn { from {transform: scale(0.9);} to {transform: scale(1);} }
  `;
  document.head.appendChild(style);

  // === Cancel button ===
  document.getElementById("cancelLogoutBtn").addEventListener("click", () => {
    overlay.remove();
    closeModal(); // your own function (kept from your code)
    showToast("Logout cancelled");
  });

  // === Confirm button ===
  document.getElementById("confirmLogoutBtn").addEventListener("click", () => {
    localStorage.removeItem(LS_KEY_LOGGED_IN);
    overlay.remove();
    showToast("Logged out");
    showLogin();
  });
});



// ==========================
// NAVIGATION / SIDEBAR
// ==========================
const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll(".page-section");
const topbarTitle = document.querySelector(".topbar-title");
const sidebar = document.getElementById("sidebar");
const hamburger = document.getElementById("hamburger");

navLinks.forEach(btn => {
  btn.addEventListener("click", () => {
    const sectionId = btn.getAttribute("data-section");
    navLinks.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    sections.forEach(sec => {
      sec.classList.toggle("active", sec.id === sectionId);
    });

    const titleMap = {
      dashboard: "Dashboard",
      customers: "Customers",
      containers: "Containers",
      invoices: "Invoices"
    };
    topbarTitle.textContent = titleMap[sectionId] || "Dashboard";

    if (window.innerWidth <= 768) {
      sidebar.classList.remove("open");
         hamburger.classList.toggle('active');
    }
  });
});

hamburger.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
document.getElementById("modalOverlay").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// ==========================
// RENDERING
// ==========================
function renderDashboard() {
  recomputeContainerTotals();
  document.getElementById("dashContainersCount").textContent = containers.length;
  document.getElementById("dashCustomersCount").textContent = customers.length;

  const totalOutstanding = containers.reduce((sum, c) => sum + Number(c.outstandingTotal || 0), 0);
  document.getElementById("dashOutstanding").textContent = formatMoney(totalOutstanding);

  const body = document.getElementById("dashContainersTableBody");
  body.innerHTML = "";
  if (!containers.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.textContent = "No containers yet.";
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }
  containers.forEach(c => {
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + c.number + "</td>" +
      "<td>" + (c.description || "") + "</td>" +
      "<td>" + (c.pickedDate || "") + "</td>" +
      "<td>" + (c.arrivedDate || "") + "</td>" +
      "<td>" + formatMoney(c.mainBalance) + "</td>" +
      "<td>" + formatMoney(c.paidTotal) + "</td>" +
      "<td>" + formatMoney(c.outstandingTotal) + "</td>";
    body.appendChild(tr);
  });
}

// Pay status based on amount vs amountPaid

function getPayStatusInfo(c) {
  const amount = Number(c.amount || 0);
  const paid = Number(c.amountPaid || 0);
  let outstanding = amount - paid;
  if (outstanding < 0) outstanding = 0;

  let label = "No Charge";
  let klass = "badge-unpaid";

  if (amount <= 0 && paid <= 0) {
    label = "No Charge";
    klass = "badge-partial";
  } else if (paid >= amount) {
    label = "Paid";
    klass = "badge-paid";
    outstanding = 0;
  } else if (paid <= 0) {
    label = "To be paid";
    klass = "badge-unpaid";
    outstanding = amount;
  } else {
    label = "Incomplete payment";
    klass = "badge-partial";
    outstanding = amount - paid;
  }
  return { label, klass, outstanding };
}

function getPickupStatusInfo(c) {
  const val = c.pickupStatus || "PAID";
  if (val === "PAID_PICKED") {
    return { label: "Paid / Picked", klass: "badge-pickup-paid-picked" };
  } else if (val === "PAID_NOT_PICKED") {
    return { label: "Paid / Not Picked", klass: "badge-pickup-paid-not" };
  } else if (val === "SENT_INVOICE") {
    return { label: "Sent Invoice", klass: "badge-pickup-sent" };
  } else {
    return { label: "To Be Paid", klass: "badge-pickup-tbp" };
  }
}

function renderCustomers() {
  const body = document.getElementById("customersTableBody");
  body.innerHTML = "";
  if (!customers.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 14;
    td.textContent = "No customers yet.";
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }
  customers.forEach(c => {
    const { label, klass, outstanding } = getPayStatusInfo(c);
    const cont = containers.find(ct => ct.id === c.containerId);
    const pickup = getPickupStatusInfo(c);
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + c.id + "</td>" +
      "<td>" + c.name + "</td>" +
      "<td>" + c.email + "</td>" +
      "<td>" + (c.phone || "") + "</td>" +
      "<td>" + (c.goods || "") + "</td>" +
      "<td>" + (c.quantity || 0) + "</td>" +
      "<td>" + (c.cbm || 0) + "</td>" +
      "<td>" + formatMoney(c.amount || 0) + "</td>" +
      "<td>" + formatMoney(c.amountPaid || 0) + "</td>" +
      "<td>" + formatMoney(outstanding || 0) + "</td>" +
      "<td><span class='badge " + klass + "'>" + label + "</span></td>" +
      "<td>" + (cont ? cont.number : "-") + "</td>" +
      "<td><span class='badge " + pickup.klass + "'>" + pickup.label + "</span></td>" +
      "<td>" +
      "<button class='btn btn-ghost' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='edit' data-id='" + c.id + "'>Edit</button> " +
      "<button class='btn btn-ghost' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='view' data-id='" + c.id + "'>View</button> " +
      "<button class='btn btn-danger' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='delete' data-id='" + c.id + "'>Delete</button> " +
      "<button class='btn btn-secondary' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='invoice' data-id='" + c.id + "'>Invoice</button>" +
      "</td>";
    body.appendChild(tr);
  });
}

// RENDER CONTAINER


function renderContainers() {
  const body = document.getElementById("containersTableBody");
  body.innerHTML = "";
  if (!containers.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.textContent = "No containers yet.";
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }
  containers.forEach(c => {
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + c.number + "</td>" +
      "<td>" + (c.description || "") + "</td>" +
      "<td>" + (c.pickedDate || "") + "</td>" +
      "<td>" + (c.arrivedDate || "") + "</td>" +
      "<td>" + formatMoney(c.mainBalance || 0) + "</td>" +
      "<td>" + formatMoney(c.paidTotal || 0) + "</td>" +
      "<td>" + formatMoney(c.outstandingTotal || 0) + "</td>" +
      "<td>" +
      "<button class='btn btn-ghost' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='edit' data-id='" + c.id + "'>Edit</button> " +
      "<button class='btn btn-ghost' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='view' data-id='" + c.id + "'>View</button> " +
      "<button class='btn btn-danger' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='delete' data-id='" + c.id + "'>Delete</button>" +
      "</td>";
    body.appendChild(tr);
  });
}

function renderInvoices() {
  const body = document.getElementById("invoicesTableBody");
  body.innerHTML = "";
  if (!invoices.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 9;
    td.textContent = "No invoices yet.";
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }
  invoices.forEach(inv => {
    const customer = customers.find(c => c.id === inv.customerId);
    const container = containers.find(c => c.id === inv.containerId);
    let badgeClass = "badge-unpaid";
    if (inv.status === "PAID") badgeClass = "badge-paid";
    else if (inv.status === "PARTIAL") badgeClass = "badge-partial";
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + inv.invoiceNumber + "</td>" +
      "<td>" + (customer ? customer.name : "") + "</td>" +
      "<td>" + (container ? container.number : "") + "</td>" +
      "<td>" + (inv.invoiceDate || "") + "</td>" +
      "<td>" + formatMoney(inv.total || 0) + "</td>" +
      "<td>" + formatMoney(inv.amountPaid || 0) + "</td>" +
      "<td>" + formatMoney(inv.balance || 0) + "</td>" +
      "<td><span class='badge " + badgeClass + "'>" + inv.status + "</span></td>" +
      "<td>" +
      "<button class='btn btn-ghost' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='pay' data-id='" + inv.id + "'>Payment</button> " +
      "<button class='btn btn-secondary' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='print' data-id='" + inv.id + "'>Print</button>" + 
      "<button class='btn btn-danger' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='delete' data-id='" + inv.id + "'>Delete</button>" +
    
      "</td>";
    body.appendChild(tr);
  });
}

function renderAll() {
  recomputeContainerTotals();
  renderDashboard();
  renderCustomers();
  renderContainers();
  renderInvoices();
}

// ==========================
// HELPERS FOR FORMS
// ==========================
function containerOptionsHTML(selectedId) {
  let html = "<option value=''>-- Select Container --</option>";
  containers.forEach(c => {
    const sel = c.id === selectedId ? "selected" : "";
    html += "<option value='" + c.id + "' " + sel + ">" + c.number + " - " + (c.description || "") + "</option>";
  });
  return html;
}

function pickupOptionsHTML(selectedVal) {
  const options = [
    { val: "PAID", label: "Paid" },
    { val: "PAID_PICKED", label: "Paid / Picked" },
    { val: "PAID_NOT_PICKED", label: "Paid / Not Picked" },
    { val: "SENT_INVOICE", label: "Sent Invoice" }
  ];
  let html = "";
  options.forEach(o => {
    const sel = (selectedVal || "PAID") === o.val ? "selected" : "";
    html += "<option value='" + o.val + "' " + sel + ">" + o.label + "</option>";
  });
  return html;
}

// ==========================
// CUSTOMER HANDLERS
// ==========================
document.getElementById("addCustomerBtn").addEventListener("click", () => {
  openCustomerForm();
});

function openCustomerForm(existing) {
  const isEdit = !!existing;
  const selectedContainerId = existing ? existing.containerId : null;
  const selectedPickup = existing ? existing.pickupStatus : "TO_BE_PAID";

  const formHtml =
    "<form id='customerForm'>" +
      "<div class='two-col'>" +
        "<div class='form-group'>" +
          "<label>Name</label>" +
          "<input type='text' id='custName' required value='" + (existing ? (existing.name || "") : "") + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Email</label>" +
          "<input type='email' id='custEmail' required value='" + (existing ? (existing.email || "") : "") + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Phone</label>" +
          "<input type='text' id='custPhone' value='" + (existing ? (existing.phone || "") : "") + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Quantity (CTNS)</label>" +
          "<input type='number' id='custQty' min='0' step='1' value='" + (existing ? (existing.quantity || "") : "") + "'>" +
        "</div>" +
      "</div>" +

      "<div class='form-group'>" +
        "<label>Goods Description</label>" +
        "<textarea id='custGoods'>" + (existing ? (existing.goods || "") : "") + "</textarea>" +
      "</div>" +

      "<div class='two-col'>" +
        "<div class='form-group'>" +
          "<label>CBM</label>" +
          "<input type='number' id='custCBM' min='0' step='0.01' value='" + (existing ? (existing.cbm || "") : "") + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Amount to be Paid (₦)</label>" +
          "<input type='number' id='custAmount' min='0' step='0.01' value='" + (existing ? (existing.amount || "") : "") + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Amount Paid (₦)</label>" +
          "<input type='number' id='custAmountPaid' min='0' step='0.01' value='" + (existing ? (existing.amountPaid || 0) : 0) + "'>" +
        "</div>" +
      "</div>" +

      "<div class='two-col'>" +
        "<div class='form-group'>" +
          "<label>Container</label>" +
          "<select id='custContainer'>" + containerOptionsHTML(selectedContainerId) + "</select>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Pickup Status</label>" +
          "<select id='custPickup'>" + pickupOptionsHTML(selectedPickup) + "</select>" +
        "</div>" +
      "</div>" +
    "</form>" +
    "<div class='modal-footer'>" +
      "<button class='btn btn-ghost' type='button' id='cancelCustBtn'>Cancel</button>" +
      "<button class='btn btn-primary' type='button' id='saveCustBtn'>" + (isEdit ? "Save Changes" : "Add Customer") + "</button>" +
    "</div>";

  openModal(isEdit ? "Edit Customer" : "Add Customer", formHtml);

  document.getElementById("cancelCustBtn").addEventListener("click", closeModal);
  document.getElementById("saveCustBtn").addEventListener("click", () => {
    const name = document.getElementById("custName").value.trim();
    const email = document.getElementById("custEmail").value.trim();
    if (!name || !email || !email.includes("@")) {
      showToast("Please enter a valid name and email (must contain @)");
      return;
    }
    const phone = document.getElementById("custPhone").value.trim();
    const goods = document.getElementById("custGoods").value.trim();
    const quantity = Number(document.getElementById("custQty").value || 0);
    const cbm = Number(document.getElementById("custCBM").value || 0);
    const amount = Number(document.getElementById("custAmount").value || 0);
    const amountPaid = Number(document.getElementById("custAmountPaid").value || 0);
    const containerVal = document.getElementById("custContainer").value;
    const containerId = containerVal ? Number(containerVal) : null;
    const pickupStatus = document.getElementById("custPickup").value || "TO_BE_PAID";

    if (isEdit) {
      existing.name = name;
      existing.email = email;
      existing.phone = phone;
      existing.goods = goods;
      existing.quantity = quantity;
      existing.cbm = cbm;
      existing.amount = amount;
      existing.amountPaid = amountPaid;
      existing.containerId = containerId;
      existing.pickupStatus = pickupStatus;
      showToast("Customer updated");
    } else {
      const newCust = {
        id: generateCustomerId(),
        name,
        email,
        phone,
        goods,
        quantity,
        cbm,
        amount,
        amountPaid,
        containerId,
        pickupStatus
      };
      customers.push(newCust);
      showToast("Customer added");
    }
    saveAll();
    closeModal();
  });
}

document.getElementById("customersTableBody").addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = Number(btn.getAttribute("data-id"));
  const action = btn.getAttribute("data-action");
  const cust = customers.find(c => c.id === id);
  if (!cust) return;

  if (action === "edit") {
    openCustomerForm(cust);
  } else if (action === "view") {
    const { label, klass, outstanding } = getPayStatusInfo(cust);
    const cont = containers.find(ct => ct.id === cust.containerId);
    const pickup = getPickupStatusInfo(cust);
    const html =
      "<div class='two-col'>" +
        "<div><strong>ID:</strong> " + cust.id + "</div>" +
        "<div><strong>Name:</strong> " + cust.name + "</div>" +
        "<div><strong>Email:</strong> " + cust.email + "</div>" +
        "<div><strong>Phone:</strong> " + (cust.phone || "") + "</div>" +
        "<div><strong>Quantity:</strong> " + (cust.quantity || 0) + "</div>" +
        "<div><strong>CBM:</strong> " + (cust.cbm || 0) + "</div>" +
        "<div><strong>Amount:</strong> ₦" + formatMoney(cust.amount || 0) + "</div>" +
        "<div><strong>Amount Paid:</strong> ₦" + formatMoney(cust.amountPaid || 0) + "</div>" +
        "<div><strong>Outstanding:</strong> ₦" + formatMoney(outstanding || 0) + "</div>" +
        "<div><strong>Pay Status:</strong> <span class='badge " + klass + "'>" + label + "</span></div>" +
        "<div><strong>Container:</strong> " + (cont ? cont.number : "-") + "</div>" +
        "<div><strong>Pickup Status:</strong> <span class='badge " + pickup.klass + "'>" + pickup.label + "</span></div>" +
      "</div>" +
      "<div style='margin-top:0.4rem;'><strong>Goods Description:</strong><br>" + (cust.goods || "") + "</div>" +
      "<div class='modal-footer'><button class='btn btn-ghost' type='button' id='okViewCust'>Close</button></div>";
    openModal("Customer Details", html);
    document.getElementById("okViewCust").addEventListener("click", closeModal);
  } else if (action === "delete") {
    const html =
      "<p style='font-size:0.85rem;'>Are you sure you want to delete this customer?</p>" +
      "<div class='modal-footer'>" +
        "<button class='btn btn-ghost' type='button' id='cancelDelCust'>Cancel</button>" +
        "<button class='btn btn-danger' type='button' id='confirmDelCust'>Delete</button>" +
      "</div>";
    openModal("Delete Customer", html);
    document.getElementById("cancelDelCust").addEventListener("click", closeModal);
    document.getElementById("confirmDelCust").addEventListener("click", () => {
      customers = customers.filter(c => c.id !== id);
      saveAll();
      closeModal();
      showToast("Customer deleted");
    });
  } else if (action === "invoice") {
    openInvoiceFormFromCustomer(cust);
  }
});

// ==========================
// CONTAINER HANDLERS
// ==========================
document.getElementById("addContainerBtn").addEventListener("click", () => {
  openContainerForm();
});

function openContainerForm(existing) {
  const isEdit = !!existing;
  const number = isEdit ? existing.number : generateContainerNumber();
  const formHtml =
    "<form id='containerForm'>" +
      "<div class='two-col'>" +
        "<div class='form-group'>" +
          "<label>Container Number</label>" +
          "<input type='text' id='contNumber' value='" + number + "' disabled>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Picked Date</label>" +
          "<input type='date' id='contPicked' value='" + (existing ? (existing.pickedDate || "") : "") + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Arrived Date</label>" +
          "<input type='date' id='contArrived' value='" + (existing ? (existing.arrivedDate || "") : "") + "'>" +
        "</div>" +
      "</div>" +
       "<div class='form-group'>" +
      "<label>Main Balance (₦)</label>" +
      "<input type='number' id='contMainBalance' min='0' step='0.01' value='" + (existing ? (existing.mainBalance || 0) : 0) + "'>" +
      "</div>" +
      "</div>" +
      "<div class='form-group'>" +
        "<label>Description</label>" +
        "<textarea id='contDesc'>" + (existing ? (existing.description || "") : "") + "</textarea>" +
      "</div>" +
      "<p style='font-size:0.75rem;color:#6c7594;'>Main balance, paid and outstanding are calculated automatically from assigned customers.</p>" +
    "</form>" +
    "<div class='modal-footer'>" +
      "<button class='btn btn-ghost' type='button' id='cancelContBtn'>Cancel</button>" +
      "<button class='btn btn-primary' type='button' id='saveContBtn'>" + (isEdit ? "Save Changes" : "Add Container") + "</button>" +
    "</div>";
  openModal(isEdit ? "Edit Container" : "Add Container", formHtml);

  document.getElementById("cancelContBtn").addEventListener("click", closeModal);
  document.getElementById("saveContBtn").addEventListener("click", () => {
    const pickedDate = document.getElementById("contPicked").value;
    const arrivedDate = document.getElementById("contArrived").value;
    const mainBalance = Number(document.getElementById("contMainBalance").value || 0);
    const description = document.getElementById("contDesc").value.trim();

    if (isEdit) {
      existing.pickedDate = pickedDate;
      existing.arrivedDate = arrivedDate;
     existing.mainBalance = mainBalance;
      existing.description = description;
      showToast("Container updated");
    } else {
      const ids = containers.map(c => c.id);
      const newId = (ids.length ? Math.max(...ids) : 0) + 1;

       const mainBalance = Number(document.getElementById("contMainBalance").value || 0);
       
      const newCont = {
        id: newId,
        number,
        pickedDate,
        arrivedDate,
        description,
        mainBalance: mainBalance,
        paidTotal: 0,
        outstandingTotal: mainBalance
      };
      containers.push(newCont);
      showToast("Container added");
    }
    saveAll();
    closeModal();
  });
}

document.getElementById("containersTableBody").addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = Number(btn.getAttribute("data-id"));
  const action = btn.getAttribute("data-action");
  const cont = containers.find(c => c.id === id);
  if (!cont) return;

  if (action === "edit") {
    openContainerForm(cont);
  } else if (action === "view") {
    const html =
      "<div class='two-col'>" +
        "<div><strong>Number:</strong> " + cont.number + "</div>" +
        "<div><strong>Picked:</strong> " + (cont.pickedDate || "") + "</div>" +
        "<div><strong>Arrived:</strong> " + (cont.arrivedDate || "") + "</div>" +
         "<div><strong>Main Balance:</strong> ₦" + formatMoney(cont.mainBalance || 0) + "</div>" +
        "<div><strong>Paid:</strong> ₦" + formatMoney(cont.paidTotal || 0) + "</div>" +
        "<div><strong>Outstanding:</strong> ₦" + formatMoney(cont.outstandingTotal || 0) + "</div>" +
      "</div>" +
      "<div style='margin-top:0.4rem;'><strong>Description:</strong><br>" + (cont.description || "") + "</div>" +
      "<div class='modal-footer'><button class='btn btn-ghost' type='button' id='okViewCont'>Close</button></div>";
    openModal("Container Details", html);
    document.getElementById("okViewCont").addEventListener("click", closeModal);
  } else if (action === "delete") {
    const html =
      "<p style='font-size:0.85rem;'>Are you sure you want to delete this container?</p>" +
      "<div class='modal-footer'>" +
        "<button class='btn btn-ghost' type='button' id='cancelDelCont'>Cancel</button>" +
        "<button class='btn btn-danger' type='button' id='confirmDelCont'>Delete</button>" +
      "</div>";
    openModal("Delete Container", html);
    document.getElementById("cancelDelCont").addEventListener("click", closeModal);
    document.getElementById("confirmDelCont").addEventListener("click", () => {
      containers = containers.filter(c => c.id !== id);
      // Unassign customers and invoices from this container
      customers = customers.map(cu => {
        if (cu.containerId === id) cu.containerId = null;
        return cu;
      });
      invoices = invoices.map(inv => {
        if (inv.containerId === id) inv.containerId = null;
        return inv;
      });
      saveAll();
      closeModal();
      showToast("Container deleted");
    });
  }
});

// ==========================
// INVOICE HANDLERS
// ==========================
function openInvoiceFormFromCustomer(customer) {
  if (!containers.length) {
    showToast("Add a container first");
    return;
  }

  const invoiceNumber = generateInvoiceNumber();
  const invoiceDate = todayISO();
  let containerOptions = containers.map(c =>
    "<option value='" + c.id + "' " + (customer.containerId === c.id ? "selected" : "") + ">" + c.number + " - " + (c.description || "") + "</option>"
  ).join("");

  const formHtml =
    "<form id='invoiceForm'>" +
      "<div class='two-col'>" +
        "<div class='form-group'>" +
          "<label>Provisional Invoice #</label>" +
          "<input type='text' id='invNumber' value='" + invoiceNumber + "' disabled>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Invoice Date</label>" +
          "<input type='date' id='invDate' value='" + invoiceDate + "' disabled>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Loading Date</label>" +
          "<input type='date' id='invLoadingDate' value=''>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Time of Arrival</label>" +
          "<input type='text' id='invArrivalTime' placeholder='e.g. 15/02/2026'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Container</label>" +
          "<select id='invContainerSelect'>" + containerOptions + "</select>" +
        "</div>" +
      "</div>" +
      "<hr style='border:none;border-top:1px solid #e4e7f5;margin:0.4rem 0;'>" +
      "<div class='two-col'>" +
        "<div class='form-group'>" +
          "<label>Customer Name</label>" +
          "<input type='text' id='invCustName' value='" + customer.name + "' disabled>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Goods Description</label>" +
          "<input type='text' id='invGoodsDesc' value='" + (customer.goods || "") + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>CBM</label>" +
          "<input type='number' id='invCBM' step='0.01' value='" + (customer.cbm || 0) + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>CTNS</label>" +
          "<input type='number' id='invCTNS' step='1' value='" + (customer.quantity || 0) + "'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Base Amount (₦)</label>" +
          "<input type='number' id='invAmount' step='0.01' value='" + (customer.amount || 0) + "'>" +
        "</div>" +
      "</div>" +
      "<div class='two-col'>" +
        "<div class='form-group'>" +
          "<label>Handling Fee (₦)</label>" +
          "<input type='number' id='invHandling' step='0.01' value='0'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Storage Fee (₦)</label>" +
          "<input type='number' id='invStorage' step='0.01' value='0'>" +
        "</div>" +
        "<div class='form-group'>" +
          "<label>Packaging Fee (₦)</label>" +
          "<input type='number' id='invPackaging' step='0.01' value='0'>" +
        "</div>" +
      "</div>" +
    "</form>" +
    "<div class='modal-footer'>" +
      "<button class='btn btn-ghost' type='button' id='cancelInvBtn'>Cancel</button>" +
      "<button class='btn btn-primary' type='button' id='saveInvBtn'>Save Invoice</button>" +
    "</div>";

  openModal("Create Invoice", formHtml);
  document.getElementById("cancelInvBtn").addEventListener("click", closeModal);
  document.getElementById("saveInvBtn").addEventListener("click", () => {
    const containerId = Number(document.getElementById("invContainerSelect").value);
    const invCBM = Number(document.getElementById("invCBM").value || 0);
    const invCTNS = Number(document.getElementById("invCTNS").value || 0);
    const baseAmount = Number(document.getElementById("invAmount").value || 0);
    const handling = Number(document.getElementById("invHandling").value || 0);
    const storage = Number(document.getElementById("invStorage").value || 0);
    const packaging = Number(document.getElementById("invPackaging").value || 0);
    const total = baseAmount + handling + storage + packaging;

    const inv = {
      id: (invoices.length ? Math.max(...invoices.map(i => i.id)) : 0) + 1,
      invoiceNumber,
      customerId: customer.id,
      containerId,
      invoiceDate,
      loadingDate: document.getElementById("invLoadingDate").value || "",
      arrivalTime: document.getElementById("invArrivalTime").value || "",
      description: document.getElementById("invGoodsDesc").value || "",
      cbm: invCBM,
      ctns: invCTNS,
      baseAmount,
      handling,
      storage,
      packaging,
      total,
      amountPaid: customer.amountPaid || 0,
      balance: total - (customer.amountPaid || 0),
      status: "UNPAID"
    };
    invoices.push(inv); 

    // Sync some info to customer record
    customer.amount = total;
    customer.containerId = containerId; 

    showToast("Invoice created");
    saveAll();
    closeModal();
  });
}

// Payment + print
document.getElementById("invoicesTableBody").addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = Number(btn.getAttribute("data-id"));
  const action = btn.getAttribute("data-action");
  const inv = invoices.find(i => i.id === id);
  if (!inv) return;
  if (action === "pay") {
    openPaymentForm(inv);
  } else if (action === "print") {
    printInvoice(inv);
  }

// 🆕 DELETE INVOICE HANDLER
  else if (action === "delete") {
    const html =
      "<p style='font-size:0.85rem;'>Are you sure you want to delete this invoice?</p>" +
      "<div class='modal-footer'>" +
        "<button class='btn btn-ghost' type='button' id='cancelDelInv'>Cancel</button>" +
        "<button class='btn btn-danger' type='button' id='confirmDelInv'>Delete</button>" +
      "</div>";
    openModal("Delete Invoice", html);

    document.getElementById("cancelDelInv").addEventListener("click", closeModal);
    document.getElementById("confirmDelInv").addEventListener("click", () => {
      invoices = invoices.filter(i => i.id !== id);
      saveAll();
      // Re-render the table immediately after delete
      const body = document.getElementById("invoicesTableBody");
      body.innerHTML = "";
      invoices.forEach(inv => {
        const customer = customers.find(c => c.id === inv.customerId);
        const container = containers.find(c => c.id === inv.containerId);
        let badgeClass = "badge-unpaid";
        if (inv.status === "PAID") badgeClass = "badge-paid";
        else if (inv.status === "PARTIAL") badgeClass = "badge-partial";
        const tr = document.createElement("tr");
        tr.innerHTML =
          "<td>" + inv.invoiceNumber + "</td>" +
          "<td>" + (customer ? customer.name : "") + "</td>" +
          "<td>" + (container ? container.number : "") + "</td>" +
          "<td>" + (inv.invoiceDate || "") + "</td>" +
          "<td>" + formatMoney(inv.total || 0) + "</td>" +
          "<td>" + formatMoney(inv.amountPaid || 0) + "</td>" +
          "<td>" + formatMoney(inv.balance || 0) + "</td>" +
          "<td><span class='badge " + badgeClass + "'>" + inv.status + "</span></td>" +
          "<td>" +
          "<button class='btn btn-ghost' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='pay' data-id='" + inv.id + "'>Payment</button> " +
          "<button class='btn btn-secondary' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='print' data-id='" + inv.id + "'>Print</button>" +
          "<button class='btn btn-danger' style='font-size:0.7rem;padding:0.2rem 0.4rem;' data-action='delete' data-id='" + inv.id + "'>Delete</button>" +
          "</td>";
        body.appendChild(tr);
      });

      closeModal();
      showToast("Invoice deleted");
    });
  }


});

function openPaymentForm(inv) {
  const html =
    "<form id='paymentForm'>" +
      "<div class='two-col'>" +
        "<div class='form-group'><label>Invoice #</label><input type='text' disabled value='" + inv.invoiceNumber + "'></div>" +
        "<div class='form-group'><label>Total (₦)</label><input type='text' disabled value='" + formatMoney(inv.total || 0) + "'></div>" +
        "<div class='form-group'><label>Already Paid (₦)</label><input type='text' disabled value='" + formatMoney(inv.amountPaid || 0) + "'></div>" +
        "<div class='form-group'><label>Outstanding (₦)</label><input type='text' disabled value='" + formatMoney(inv.balance || 0) + "'></div>" +
      "</div>" +
      "<div class='form-group'><label>New Payment Amount (₦)</label><input type='number' id='payAmount' min='0' step='0.01' value='" + (inv.balance || 0) + "'></div>" +
    "</form>" +
    "<div class='modal-footer'>" +
      "<button class='btn btn-ghost' type='button' id='cancelPayBtn'>Cancel</button>" +
      "<button class='btn btn-primary' type='button' id='savePayBtn'>Save Payment</button>" +
    "</div>";
  openModal("Record Payment", html);
  document.getElementById("cancelPayBtn").addEventListener("click", closeModal);
  document.getElementById("savePayBtn").addEventListener("click", () => {
    const payAmount = Number(document.getElementById("payAmount").value || 0);
    let newPaid = Number(inv.amountPaid || 0) + payAmount;
    if (newPaid >= inv.total) {
      newPaid = inv.total;
      inv.amountPaid = inv.total;
      inv.balance = 0;
      inv.status = "PAID";
    } else if (newPaid <= 0) {
      inv.amountPaid = 0;
      inv.balance = inv.total;
      inv.status = "UNPAID";
    } else {
      inv.amountPaid = newPaid;
      inv.balance = inv.total - newPaid;
      inv.status = "PARTIAL";
    }
    

    // Sync to customer record for container balances
    const cust = customers.find(c => c.id === inv.customerId);
    if (cust) {
      cust.amount = inv.total;
      cust.amountPaid = inv.amountPaid;
      cust.containerId = inv.containerId;
    }

    showToast("Payment updated");
    saveAll();
    closeModal();
  });
}

function printInvoice(inv) {
  const customer = customers.find(c => c.id === inv.customerId);
  const container = containers.find(c => c.id === inv.containerId);

  const name = customer ? customer.name : "";
  const description = inv.description || (customer ? customer.goods : "");
  const cbm = inv.cbm || (customer ? customer.cbm : 0);
  const ctns = inv.ctns || (customer ? customer.quantity : 0);
  const amount = inv.baseAmount || (customer ? customer.amount : 0);
  const total = inv.total || amount;
const NTlogo = window.location.origin + "/images/NTlogo.jpg";
  const html =
   "<!DOCTYPE html>" +
"<html><head><title>Invoice " + inv.invoiceNumber + "</title>" +
"<style>" +
"body{font-family:Roboto,Arial,sans-serif;font-size:12px;color:#111;margin:0;padding:20px;background-color:#f8f8f8;line-height:20px;}" +
"table{border-collapse:collapse;width:100%;font-size:13px;margin-top:20px;}" +
"th, td{border:1px solid #f7f3f3ff;padding:4px;}" +
"th{text-align:left;background:#f5f7ff;}" +
"td{text-align:left;}" +
"/* Header styling */" +
".invoice-header{display:flex;gap:10px;align-items:center;border-bottom:3px solid #0059c8;padding-bottom:10px;}" +
".invoice-header img{border-radius:10px;object-fit:cover;;}" +
".company-info{font-size:18px;font-weight:700;color:#0059c8;}" +
".invoice-info{font-size:13px;color:#444;margin-top:4px;}" +
"/* Customer info and table section */" +
".customer-info{margin-top:20px;border-bottom:2px solid red;padding-bottom:10px;}" +
".customer-info div{font-size:11px;color:#444;}" +
"span{font-size:11px;color:#b3312d;}" +
"strong{colo:red;}" +
"/* Table */" +
"table{border-top:1px solid black;border-bottom:1px solid black;}" +
"/* Footer Section */" +
".footer-info{margin-top:16px;font-size:11px;border-top:1px solid #0059c8;;padding-top:8px;}" +
".footer-info strong{font-weight:600;}" +
".terms{font-size:10px;color:#444;margin-top:8px;}" +
"em{font-size:16px;color: #6ca0f0ff;margin-top:8px;text-align: center; font-weight: bold;}" +
".terms li7{color:red;}" +
"/* Background color for the invoice */" +
"body{background-color:#f5f5f5;}" +
"</style></head><body>" +
"<div class='invoice-header'>" +
"<div style='width:50px;height:50px;display:flex;text-items:center;justify-content:center;'>" +
"<img src='" + NTlogo + "' width='50' height='50'  alt='Logo' />" +
"</div>" +
"<div class='company-info'>" +
"<div>N/G LOGISTICS LTD</div>" +
"<div class='invoice-info'>Kano, Nigeria</div>" +
"</div>" +
"</div>" +
"<div style='text-align:right;'>" +
"<div style='font-weight:700;font-size:14px;'>PROVISIONAL INVOICE</div>" +
"<div style='font-size:13px;margin-top:5px;'>Invoice No: " + inv.invoiceNumber + "</div>" +
"<div style='font-size:11px;'>Invoice Date: " + (inv.invoiceDate || "") + "</div>" +
"<div style='font-size:11px;'>Loading Date: " + (inv.loadingDate || "-") + "</div>" +
"<div style='font-size:11px;'>Time of Arrival: " + (inv.arrivalTime || "-") + "</div>" +
"</div>" +
"<div class='customer-info'>" +
"<div><strong>Bill To:</strong> " + (name || "-") + "<div>" +
(customer && customer.email ? customer.email : "") + "<div>" +
(customer && customer.phone ? customer.phone : "") + "</div>" +
"</div>" +
"<div style='text-align:right;'>" +
"<strong>Container:</strong> " + (container ? container.number : "-") + "<br>" +
"<span style='font-size:11px;'>" + (container && container.description ? container.description : "") + "</span>" +
"</div>" +
"</div>" +

"<table>" +
"<thead>" +
"<tr>" +
"<th>Customer Name</th>" +
"<th>Description</th>" +
"<th style='text-align:right;'>CBM</th>" +
"<th style='text-align:right;'>CTNS</th>" +
"<th style='text-align:right;'>Amount (₦)</th>" +
"</tr>" +
"</thead>" +
"<tbody>" +
"<tr>" +
"<td>" + name + "</td>" +
"<td>" + (description || "") + "</td>" +
"<td style='text-align:right;'>" + cbm + "</td>" +
"<td style='text-align:right;'>" + ctns + "</td>" +
"<td style='text-align:right;'>₦" + formatMoney(amount) + "</td>" +
"</tr>" +
"</tbody>" +
"</table>" +

"<div style='margin-top:8px;font-size:11px;text-align:right;'>" +
"<div><strong>Base Amount:</strong> ₦" + formatMoney(inv.baseAmount || 0) + "</div>" +
"<div><strong>Handling Fee:</strong> ₦" + formatMoney(inv.handling || 0) + "</div>" +
"<div><strong>Storage Fee:</strong> ₦" + formatMoney(inv.storage || 0) + "</div>" +
"<div><strong>Packaging Fee:</strong> ₦" + formatMoney(inv.packaging || 0) + "</div>" +
"<div style='margin-top:4px;font-size:12px;border-bottom:1px solid black;'><strong>Total:</strong> ₦" + formatMoney(total) + "</div>" +
"</div>" +

"<div class='footer-info'>" +
"<strong>NAIRA BANK DETAILS</strong><br>" +
"Bank: JAIZ BANK <br>" +
"Account Name: N&G GLOBAL CARGO LTD<br>" +
"Account Number: 0021798920<br>" +
"Currency: NGN (₦)" +
"</div>" +

"<div class='terms'>" +
"<strong>NOTES:</strong>" +
"<ul>" +
"<li>1. N&G LOGISTICS does NOT  ship contrabands goods. your goods will be secure checked and if any narcoticss. ammunition or banned substances are detected involved persons will both be reported to relevant authorities without prir notice.</li>" +
"<li>2.OUR departure timelines are subject to cargo availaabilty.</li>" +
"<li>3. Ship transit times may change without recourse to us.</li>" +
"<li>4. Cargo may require inspection by customs and other regulatory bordies at their instance and time.</li>"+
"<li>5. Our minimum CBM is 0.05 All items below 0.05CBM will be charged per our minimum CBM.</li>" +
"<li>6. Goods stored in our werehouse are subject to wherehouse Nigeria to comfirm CBM before payments are made.</li>" +
"<span><li>7. After goods have arrived, leaving items at the wherehouse afor more than 4 days will incur a whereHouse charge of ₦500 per day.</span></li>" +
"<em class='thanks'> THANK YOU FOR CHOOSING N&G LOGISTICS <br> GOD BLESS !!! :</em>" +
"</ul>" +

"</div>" +

"</body></html>";

  const win = window.open("", "", "width=800,height=900");
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
  win.close();
}

// ==========================
// INITIAL LOAD
// ==========================
(function init() {
  loadAll();
  const loggedIn = localStorage.getItem(LS_KEY_LOGGED_IN) === "true";
  if (loggedIn) {
    showApp();
    renderAll();
  } else {
    showLogin();
  }
})();
