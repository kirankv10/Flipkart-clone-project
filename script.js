// ================== PRODUCT DATA ==================
const PRODUCTS = [
  // Phones
  { name:"Apple iPhone 16 (128 GB)", brand:"Apple", category:"mobiles", price:64900, rating:4.6, image:"img/phones/apple.jpg" },
  { name:"Apple iPhone 17 (256 GB)", brand:"Apple", category:"mobiles", price:82900, rating:4.6, image:"img/phones/apple.jpg" },
  { name:"Samsung Galaxy S Series", brand:"Samsung", category:"mobiles", price:55999, rating:4.4, image:"img/phones/samsung.jpg" },
  { name:"Redmi Note Series", brand:"Redmi", category:"mobiles", price:19999, rating:4.1, image:"img/phones/redmi.jpg" },

  // Laptops
  { name:"Dell Inspiron 15 Laptop", brand:"Dell", category:"laptop", price:45990, rating:4.3, image:"img/laptops/dell.jpg" },
  { name:"ASUS Vivobook Laptop", brand:"ASUS", category:"laptop", price:39990, rating:4.4, image:"img/laptops/asus.jpg" },
  { name:"Samsung Galaxy Book Laptop", brand:"Samsung", category:"laptop", price:64990, rating:4.4, image:"img/laptops/samsung.jpg" },

  // Shoes / Sandles / Clothes / Watches
  { name:"Nike Shoes", brand:"Nike", category:"shoes", price:2999, rating:4.2, image:"img/shoes.jpg" },
  { name:"Running Shoes", brand:"Generic", category:"shoes", price:1999, rating:4.0, image:"img/shoes.jpg" },
  { name:"Sandles for Men", brand:"Generic", category:"sandles", price:799, rating:4.0, image:"img/shoes.jpg" },
  { name:"Clothing - Shirt", brand:"Generic", category:"clothes", price:399, rating:4.1, image:"img/clothes.jpg" },
  { name:"Clothing - Casual Wear", brand:"Generic", category:"clothes", price:599, rating:4.0, image:"img/clothes.jpg" },
  { name:"Smart Watch", brand:"Generic", category:"watches", price:1399, rating:4.1, image:"img/watch.jpg" },
  { name:"Gshock Watches", brand:"Generic", category:"watches", price:8995, rating:4.3, image:"img/watch.jpg" },
];

// ================== DOM ==================
const homeView = document.getElementById("homeView");
const resultsView = document.getElementById("resultsView");

const searchBox = document.getElementById("searchBox");
const searchBtn = document.getElementById("searchBtn");

const homeLink = document.getElementById("homeLink");
const aboutLink = document.getElementById("aboutLink");
const contactLink = document.getElementById("contactLink");
const homeLogo = document.getElementById("homeLogo");

const aboutPanel = document.getElementById("aboutPanel");
const contactPanel = document.getElementById("contactPanel");

const resultsTitle = document.getElementById("resultsTitle");
const crumbs = document.getElementById("crumbs");
const sortSelect = document.getElementById("sortSelect");

const minPrice = document.getElementById("minPrice");
const maxPrice = document.getElementById("maxPrice");
const applyPrice = document.getElementById("applyPrice");

const rating4 = document.getElementById("rating4");
const rating3 = document.getElementById("rating3");

const brandFilters = document.getElementById("brandFilters");
const productsGrid = document.getElementById("productsGrid");
const noResults = document.getElementById("noResults");

let currentList = [];
let selectedBrands = new Set();
let currentView = "home"; // prevents flicker view toggling

// ================== UTIL ==================
function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function normalizeQuery(q) {
  q = (q || "").toLowerCase().trim();
  if (!q) return "";

  if (q.includes("phone") || q.includes("iphone") || q.includes("mobile")) return "mobiles";
  if (q.includes("laptop") || q.includes("asus") || q.includes("dell") || q.includes("galaxy book")) return "laptop";
  if (q.includes("shoe") || q.includes("nike")) return "shoes";
  if (q.includes("sandle") || q.includes("sandles") || q.includes("slipper")) return "sandles";
  if (q.includes("cloth") || q.includes("shirt") || q.includes("fashion")) return "clothes";
  if (q.includes("watch") || q.includes("gshock")) return "watches";

  return q;
}

// ================== VIEW HELPERS ==================
function showHome() {
  if (currentView === "home") return;
  resultsView.classList.add("hidden");
  homeView.classList.remove("hidden");
  aboutPanel.classList.add("hidden");
  contactPanel.classList.add("hidden");
  currentView = "home";
}

function showResults() {
  if (currentView === "results") return;
  homeView.classList.add("hidden");
  resultsView.classList.remove("hidden");
  aboutPanel.classList.add("hidden");
  contactPanel.classList.add("hidden");
  currentView = "results";
}

// ================== BRAND FILTER UI ==================
function buildBrandFilters(list) {
  brandFilters.innerHTML = "";
  selectedBrands.clear();

  const brands = [...new Set(list.map(p => p.brand))].sort();
  brands.forEach(b => {
    const row = document.createElement("label");
    row.className = "chk";
    row.innerHTML = `<input type="checkbox" checked> ${b}`;
    const checkbox = row.querySelector("input");

    selectedBrands.add(b);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) selectedBrands.add(b);
      else selectedBrands.delete(b);
      applyAllFilters();
    });

    brandFilters.appendChild(row);
  });
}

// ================== RENDER ==================
function renderProducts(list) {
  productsGrid.innerHTML = "";

  if (!list.length) {
    noResults.classList.remove("hidden");
    return;
  }
  noResults.classList.add("hidden");

  list.forEach(p => {
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <img src="${p.image}" alt="${p.name}"
           onerror="this.onerror=null; this.src='img/phones/apple.jpg';">
      <div class="pad">
        <h4>${p.name}</h4>
        <div class="brand">${p.brand}</div>
        <div class="price">₹${p.price.toLocaleString()}</div>
        <div class="rating">${p.rating} ★</div>
      </div>
    `;
    productsGrid.appendChild(card);
  });
}

// ================== FILTER + SORT ==================
function applyAllFilters() {
  let list = [...currentList];

  // brand
  list = list.filter(p => selectedBrands.has(p.brand));

  // rating
  if (rating4.checked) list = list.filter(p => p.rating >= 4.0);
  else if (rating3.checked) list = list.filter(p => p.rating >= 3.0);

  // price
  const min = Number(minPrice.value || 0);
  const max = Number(maxPrice.value || 1e12);
  list = list.filter(p => p.price >= min && p.price <= max);

  // sort
  if (sortSelect.value === "low") list.sort((a,b) => a.price - b.price);
  if (sortSelect.value === "high") list.sort((a,b) => b.price - a.price);

  renderProducts(list);
}

// ================== SEARCH ==================
function runSearch(rawQuery) {
  const typed = (rawQuery || "").trim();
  const mapped = normalizeQuery(typed);

  // show results only once (prevents flicker)
  showResults();

  crumbs.textContent = `Home › ${mapped || "Results"}`;
  resultsTitle.textContent = typed ? `Showing results for "${typed}"` : `Showing results`;

  // base results:
  let list = PRODUCTS.filter(p => {
    const blob = `${p.name} ${p.brand} ${p.category}`.toLowerCase();
    if (!typed) return true;
    return blob.includes(typed.toLowerCase()) || p.category === mapped;
  });

  currentList = list;

  // reset filters
  rating4.checked = false;
  rating3.checked = false;
  minPrice.value = 0;
  maxPrice.value = 100000;
  sortSelect.value = "relevance";

  buildBrandFilters(currentList);
  applyAllFilters();
}

// ================== EVENTS ==================
searchBtn.addEventListener("click", () => runSearch(searchBox.value));
searchBox.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runSearch(searchBox.value);
});

// Live search (debounced) - optional: comment if you don't want
searchBox.addEventListener("input", debounce(() => {
  if (searchBox.value.trim().length >= 2) runSearch(searchBox.value);
}, 300));

document.querySelectorAll(".cat-item, .deal-card").forEach(btn => {
  btn.addEventListener("click", () => runSearch(btn.dataset.q));
});

homeLink.addEventListener("click", (e) => { e.preventDefault(); showHome(); searchBox.value=""; });
homeLogo.addEventListener("click", () => { showHome(); searchBox.value=""; });

aboutLink.addEventListener("click", (e) => {
  e.preventDefault();
  showHome();
  aboutPanel.classList.remove("hidden");
  contactPanel.classList.add("hidden");
});

contactLink.addEventListener("click", (e) => {
  e.preventDefault();
  showHome();
  contactPanel.classList.remove("hidden");
  aboutPanel.classList.add("hidden");
});

applyPrice.addEventListener("click", applyAllFilters);
sortSelect.addEventListener("change", applyAllFilters);

rating4.addEventListener("change", () => {
  if (rating4.checked) rating3.checked = false;
  applyAllFilters();
});
rating3.addEventListener("change", () => {
  if (rating3.checked) rating4.checked = false;
  applyAllFilters();
});

// start
showHome();
