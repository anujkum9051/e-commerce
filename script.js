let products = [];
let cart = [];
let currentCategory = "all";

document.addEventListener("DOMContentLoaded", () => {
  loadProducts();
  setupEventListeners(); 
});

// ================= LOAD PRODUCTS =================
async function loadProducts() {
  try {
    const response = await fetch("https://fakestoreapi.com/products");
    products = await response.json();
    renderFeaturedProducts();
    renderProducts();
    updateCartUI();
  } catch (error) {
    console.error("Error loading products:", error);
    document.getElementById("productsGrid").innerHTML = `<div class="loading"><p>Failed to load products. Try again later.</p></div>`;
  }
}

// ================= FEATURED PRODUCTS =================
function renderFeaturedProducts() {
  const container = document.getElementById("featuredProducts");
  if (!container) return;

  const featured = products.slice(0, 2);

  container.innerHTML = featured.map((product, index) => `
    <div class="featured-product">
      <div class="product-badge ${index === 1 ? "dark" : ""}">
        ${index === 0 ? "Our Pick" : "Your Choice"}
      </div>

      <button class="wishlist-btn" onclick="toggleWishlist(this)">
        <i class="far fa-heart"></i>
      </button>

      <img src="${product.image}" class="product-image">

      <div class="product-info">
        <h4>${product.title.substring(0, 30)}...</h4>
        <button class="product-price ${index === 1 ? "dark" : ""}" 
          onclick="addToCart(${product.id})">
          $${product.price} - Add
        </button>
      </div>
    </div>
  `).join("");
}

// ================= PRODUCT GRID =================
function renderProducts(searchQuery = "") {
  const container = document.getElementById("productsGrid");
  if (!container) return;

  let filteredProducts = products;

  // 1. Foolproof Category Filtering
  if (currentCategory !== "all") {
    filteredProducts = filteredProducts.filter(p => {
      const apiCategory = p.category.toLowerCase();
      
      switch(currentCategory) {
        case "mens":
          return apiCategory === "men's clothing";
        case "womens":
          return apiCategory === "women's clothing";
        case "electronics":
          return apiCategory === "electronics";
        case "clothing": // For the sidebar
          return apiCategory.includes("clothing");
        case "jewelery": // For the sidebar
          return apiCategory === "jewelery";
        default:
          return true;
      }
    });
  }

  // 2. Filter by Search Query
  const safeQuery = (searchQuery || "").toString().toLowerCase().trim();
  if (safeQuery !== "") {
    filteredProducts = filteredProducts.filter(p =>
      p.title.toLowerCase().includes(safeQuery)
    );
  }

  if (!filteredProducts.length) {
    container.innerHTML = `<div class="empty-cart" style="grid-column: 1 / -1;"><p>No products found.</p></div>`;
    return;
  }

  container.innerHTML = filteredProducts.map(product => `
    <div class="product-card">
      <button class="wishlist-btn" onclick="toggleWishlist(this)">
        <i class="far fa-heart"></i>
      </button>

      <img src="${product.image}" class="product-image">

      <div class="product-info">
        <h4>${product.title.substring(0, 40)}...</h4>
        <p style="color:#64748b;font-size:0.875rem;margin:0.5rem 0;">
          $${product.price}
        </p>
        <button class="add-to-cart-btn" onclick="addToCart(${product.id})">
          Add to Cart
        </button>
      </div>
    </div>
  `).join("");
}

// ================= ADD TO CART =================
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  const existing = cart.find(item => item.id === productId);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  updateCartUI();
  if (document.getElementById("checkoutOverlay").style.display === "flex") {
      renderCheckout();
  }
  showNotification("Added to cart!");
}

// ================= REMOVE =================
function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  updateCartUI();
  renderCheckout();
}

// ================= UPDATE QUANTITY =================
function updateQuantity(productId, change) {
  const item = cart.find(item => item.id === productId);
  if (!item) return;

  item.quantity += change;

  if (item.quantity <= 0) {
    removeFromCart(productId);
  } else {
    updateCartUI();
    renderCheckout();
  }
}

// ================= WISHLIST =================
function toggleWishlist(btn) {
  const icon = btn.querySelector("i");
  if (icon.classList.contains("far")) {
    icon.className = "fas fa-heart";
    icon.style.color = "#ef4444";
  } else {
    icon.className = "far fa-heart";
    icon.style.color = "";
  }
}

// ================= CART BADGE =================
function updateCartUI() {
  const badge = document.getElementById("cartBadge");
  if (!badge) return;

  const total = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = total;
  badge.style.display = total > 0 ? "flex" : "none";
}

// ================= CHECKOUT =================
function showCheckout() {
  const overlay = document.getElementById("checkoutOverlay");
  if (!overlay) return;
  overlay.style.display = "flex";
  renderCheckout();
}

function renderCheckout() {
  const content = document.getElementById("checkoutContent");
  const footer = document.getElementById("checkoutFooter");
  const totalAmount = document.getElementById("totalAmount");

  if (!content || !footer || !totalAmount) return;

  if (!cart.length) {
    content.innerHTML = `
      <div class="empty-cart">
        <i class="fas fa-shopping-cart" style="font-size: 3rem; color: #e2e8f0; margin-bottom: 1rem"></i>
        <p>Your cart is empty</p>
      </div>
    `;
    footer.style.display = "none";
    return;
  }

  content.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" width="60" height="60">
      <div style="display:flex; flex-direction:column; gap:5px; flex:1;">
        <div style="font-weight:600; font-size:0.9rem;">${item.title.substring(0, 30)}...</div>
        <div style="color:#64748b;">$${(item.price * item.quantity).toFixed(2)}</div>
        <div style="display:flex; align-items:center; margin-top:5px;">
          <button onclick="updateQuantity(${item.id}, -1)">-</button>
          <span style="font-weight:600; margin:0 10px;">${item.quantity}</span>
          <button onclick="updateQuantity(${item.id}, 1)">+</button>
          <button onclick="removeFromCart(${item.id})" style="color:#ef4444; background:none; margin-left:auto;">Remove</button>
        </div>
      </div>
    </div>
  `).join("");

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  totalAmount.textContent = `Total: ${total.toFixed(2)}`;
  footer.style.display = "block";
}

// ================= NOTIFICATION =================
function showNotification(message) {
  const notif = document.createElement("div");
  notif.textContent = message;
  notif.style.cssText = `
    position:fixed; bottom:20px; right:20px;
    background:#3b82f6; color:white; padding:10px 15px;
    border-radius:8px; font-weight:600; z-index:2000;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  `;
  document.body.appendChild(notif);
  setTimeout(() => {
    notif.style.opacity = '0';
    notif.style.transition = 'opacity 0.3s ease';
    setTimeout(() => notif.remove(), 300);
  }, 2000);
}

// ================= EVENTS =================
function setupEventListeners() {
  const getSearchText = () => {
    const searchInput = document.getElementById("searchInput");
    return searchInput ? searchInput.value : "";
  };

  // ===== TOP FILTER TABS =====
  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      currentCategory = tab.dataset.category || "all";
      renderProducts(getSearchText());
    });
  });

  // ===== GET DISCOUNT BUTTON =====
  const promoBtn = document.getElementById("promoBtn");
  if (promoBtn) {
    promoBtn.addEventListener("click", () => {
      currentCategory = "all";
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      const allTab = document.querySelector(".tab[data-category='all']");
      if (allTab) allTab.classList.add("active");
      
      renderProducts(getSearchText());
      document.getElementById("productsGrid").scrollIntoView({ behavior: "smooth" });
      showNotification("Discount Activated 🎉");
    });
  }

  // ===== SIDEBAR NAV ITEMS =====
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelectorAll(".nav-item").forEach(i => i.classList.remove("active"));
      item.classList.add("active");

      const text = item.textContent.trim().toLowerCase();
      if (text.includes("popular")) currentCategory = "all";
      else if (text.includes("clothing")) currentCategory = "clothing";
      else if (text.includes("gifts")) currentCategory = "jewelery";
      else if (text.includes("inspiration")) currentCategory = "electronics";

      // Match top tabs to sidebar if possible
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      if (currentCategory === "all" || currentCategory === "electronics") {
        const matchingTab = document.querySelector(`.tab[data-category='${currentCategory}']`);
        if (matchingTab) matchingTab.classList.add("active");
      }

      renderProducts(getSearchText());
    });
  });
  
  // ===== EXPLORE BUTTON =====
  const exploreBtn = document.getElementById("exploreBtn");
  if (exploreBtn) {
    exploreBtn.addEventListener("click", () => {
      currentCategory = "all";
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      const firstTab = document.querySelector(".tab[data-category='all']");
      if (firstTab) firstTab.classList.add("active");

      renderProducts(getSearchText());
      document.getElementById("productsGrid").scrollIntoView({ behavior: "smooth" });
    });
  }

  // ===== SEARCH FUNCTIONALITY =====
  const searchBtn = document.getElementById("searchBtn");
  const searchInput = document.getElementById("searchInput");

  if (searchBtn && searchInput) {
    searchBtn.addEventListener("click", () => {
      if (searchInput.style.display === "none" || searchInput.style.display === "") {
        searchInput.style.display = "block";
        searchInput.focus();
      } else {
        searchInput.style.display = "none";
        searchInput.value = "";
        renderProducts(); 
      }
    });
    searchInput.addEventListener("input", (e) => {
      renderProducts(e.target.value);
    });
  }

  // ===== SORT / SLIDERS BUTTON =====
  const sortBtn = document.getElementById("sortBtn");
  let isAscending = true;

  if (sortBtn) {
    sortBtn.addEventListener("click", () => {
      products.sort((a, b) => isAscending ? a.price - b.price : b.price - a.price);
      isAscending = !isAscending; 
      renderFeaturedProducts();
      renderProducts(getSearchText());
      showNotification(`Sorted Price: ${isAscending ? 'High to Low' : 'Low to High'}`);
    });
  }

  // ===== CART OPEN / CLOSE =====
  const cartBtn = document.getElementById("cartBtn");
  if (cartBtn) cartBtn.addEventListener("click", showCheckout);

  const closeBtn = document.getElementById("closeCheckout");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      document.getElementById("checkoutOverlay").style.display = "none";
    });
  }
}
document.addEventListener("DOMContentLoaded", () => {

  const aiBtn = document.getElementById("aiBtn");
  const aiBox = document.getElementById("aiBox");
  const sendBtn = document.getElementById("sendBtn");
  const aiInput = document.getElementById("aiInput");
  const chatMessages = document.getElementById("chatMessages");

  if (!aiBtn || !aiBox) return;

  aiBtn.addEventListener("click", () => {
    aiBox.style.display =
      aiBox.style.display === "flex" ? "none" : "flex";
  });

  sendBtn.addEventListener("click", sendMessage);

  aiInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") sendMessage();
  });

 async function sendMessage() {
    const message = aiInput.value.trim();
    if (!message) return;

    // 1. User ka message screen pe dikhao
    chatMessages.innerHTML += `<div style="text-align:right;margin:5px 0;"><span style="background:#3b82f6;color:white;padding:8px;border-radius:8px;display:inline-block;">${message}</span></div>`;
    aiInput.value = "";

    try {
        const response = await fetch("http://localhost:5000/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: message }) // Key name 'message' hona chahiye
        });

        const data = await response.json();

        // 2. AI ka reply screen pe dikhao
        chatMessages.innerHTML += `<div style="text-align:left;margin:5px 0;"><span style="background:#f1f5f9;padding:8px;border-radius:8px;display:inline-block;">${data.reply || "Error: " + data.error}</span></div>`;

    } catch (error) {
        chatMessages.innerHTML += `<div style="color:red;">Connection error! Check if server is running.</div>`;
    }
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

});