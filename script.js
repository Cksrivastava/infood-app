const nav = document.querySelector("nav");
const navToggle = document.querySelector(".nav-toggle");

if (navToggle && nav) {
  navToggle.addEventListener("click", () => {
    nav.classList.toggle("nav-open");
  });
}

// Intersection observer & helper to (re)observe dynamically added items
let observer;
function observeRevealItems() {
  const revealItems = document.querySelectorAll(
    ".images .card, .food-card, .main4 img, .banner, .reveal"
  );

  revealItems.forEach((item) => item.classList.add("reveal"));

  if (observer) {
    // disconnect previous observer to avoid duplicates
    observer.disconnect();
  }

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index * 70, 420)}ms`;
    observer.observe(item);
  });
}

// Static defaults to pre-populate database (localStorage)
const DEFAULT_LOGO = './rect_logo.jpeg';
const DEFAULT_CATEGORIES = [
  { name: 'Biryani', image: './879092970fe224f734b11609174f6b95.jpg' },
  { name: 'pizza', image: './pizza.jpg' },
  { name: 'Burger', image: './burger.jpg' },
  { name: 'chinese', image: './chinese.jpg' },
  { name: 'Indian', image: './indian.jpg' }
];
const DEFAULT_RESTAURANTS = [
  {
    name: 'Paradise Biryani',
    cuisine: 'Biryani, North Indian',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1200&auto=format&fit=crop',
    time: '25-35',
    rating: '4.3',
    offer: '20',
    price: '₹₹'
  },
  {
    name: 'Pizza Corner',
    cuisine: 'Pizza, Fast Food',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop',
    time: '20-30',
    rating: '4.2',
    offer: '15',
    price: '₹₹'
  },
  {
    name: 'Burger Hub',
    cuisine: 'Burger, Fast Food',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1200&auto=format&fit=crop',
    time: '15-25',
    rating: '4.4',
    offer: '10',
    price: '₹'
  },
  {
    name: 'Chinese Wok',
    cuisine: 'Chinese, Asian',
    image: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?q=80&w=1200&auto=format&fit=crop',
    time: '20-30',
    rating: '4.1',
    offer: '20',
    price: '₹₹'
  }
];
const DEFAULT_BANNERS = [
  { title: 'Banner 1', image: './img1.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' },
  { title: 'Banner 2', image: './img2.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' },
  { title: 'Banner 3', image: './img3.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' }
];

// Helper to normalize local or web image paths
function normalizeImagePath(path, fallback) {
  if (!path || path.trim() === '') return fallback;
  const p = path.trim();
  if (p.startsWith('http://') || p.startsWith('https://') || p.startsWith('./') || p.startsWith('/') || p.startsWith('data:')) {
    return p;
  }
  return './' + p;
}

// Dynamic content loader (non-destructive: only replaces sections when data exists)
document.addEventListener('DOMContentLoaded', async () => {
  // Pre-populate localStorage fallback defaults if they don't exist
  try {
    if (localStorage.getItem('categories') === null) {
      localStorage.setItem('categories', JSON.stringify(DEFAULT_CATEGORIES));
    }
    if (localStorage.getItem('restaurants') === null) {
      localStorage.setItem('restaurants', JSON.stringify(DEFAULT_RESTAURANTS));
    }
    if (localStorage.getItem('banners') === null) {
      localStorage.setItem('banners', JSON.stringify(DEFAULT_BANNERS));
    }
    if (localStorage.getItem('navLogo') === null) {
      localStorage.setItem('navLogo', DEFAULT_LOGO);
    }
  } catch (e) {
    console.error('Error pre-populating localStorage defaults', e);
  }

  let navLogo = DEFAULT_LOGO;
  let categories = DEFAULT_CATEGORIES;
  let restaurants = DEFAULT_RESTAURANTS;
  let banners = DEFAULT_BANNERS;

  // Try to load data from server
  try {
    const response = await fetch('/api/data');
    if (response.ok) {
      const serverData = await response.json();
      if (serverData) {
        navLogo = serverData.navLogo || DEFAULT_LOGO;
        categories = serverData.categories || DEFAULT_CATEGORIES;
        restaurants = serverData.restaurants || DEFAULT_RESTAURANTS;
        banners = serverData.banners || DEFAULT_BANNERS;
        
        // Also update local storage to keep them in sync as cache
        localStorage.setItem('navLogo', navLogo);
        localStorage.setItem('categories', JSON.stringify(categories));
        localStorage.setItem('restaurants', JSON.stringify(restaurants));
        localStorage.setItem('banners', JSON.stringify(banners));
      }
    } else {
      throw new Error('Server response not OK');
    }
  } catch (err) {
    console.warn('Could not fetch data from server, falling back to localStorage cache:', err);
    // fallback to local storage
    try {
      navLogo = localStorage.getItem('navLogo') || DEFAULT_LOGO;
      categories = JSON.parse(localStorage.getItem('categories')) || DEFAULT_CATEGORIES;
      restaurants = JSON.parse(localStorage.getItem('restaurants')) || DEFAULT_RESTAURANTS;
      banners = JSON.parse(localStorage.getItem('banners')) || DEFAULT_BANNERS;
    } catch (e) {
      console.error('Error parsing cached localStorage data', e);
    }
  }

  // Load custom logo
  try {
    const logoEl = document.getElementById('navLogo');
    if (logoEl) logoEl.src = normalizeImagePath(navLogo, DEFAULT_LOGO);

    // categories
    const validCategories = Array.isArray(categories) ? categories.filter(cat => cat && cat.name && cat.name.trim() !== '') : [];
    const categoriesSection = document.getElementById('categories');
    if (categoriesSection) {
      categoriesSection.innerHTML = validCategories.map(cat => `
        <div class="card" style="width: 10rem">
          <img src="${normalizeImagePath(cat.image, './rect_logo.jpeg')}" class="card-img-top" alt="${cat.name || ''}" />
          <div class="card-body">
            <p class="card-text">${cat.name || ''}</p>
          </div>
        </div>`).join('');
    }

    // restaurants
    const validRestaurants = Array.isArray(restaurants) ? restaurants.filter(rest => rest && rest.name && rest.name.trim() !== '') : [];
    const restaurantSection = document.getElementById('restaurants');
    if (restaurantSection) {
      restaurantSection.innerHTML = validRestaurants.map(rest => `
        <div class="food-card">
          <div class="image-box">
            <img src="${normalizeImagePath(rest.image, 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1200&auto=format&fit=crop')}" alt="${rest.name || ''}">
            <span class="offer">${rest.offer || '0'}% OFF</span>
            <span class="rating">★ ${rest.rating || '0'}</span>
          </div>
          <div class="food-content">
            <h3>${rest.name || ''}</h3>
            <p>${rest.cuisine || ''}</p>
            <div class="food-info">
              <span>⏰ ${rest.time || ''} mins</span>
              <span>•</span>
              <span>${rest.price || ''}</span>
            </div>
          </div>
        </div>`).join('');
    }

    // banners
    const validBanners = Array.isArray(banners) ? banners.filter(b => b && b.title && b.title.trim() !== '') : [];
    const bannersSection = document.getElementById('banners');
    if (bannersSection) {
      bannersSection.innerHTML = validBanners.map(b => `
        <a target="_blank" href="${b.link || '#'}" class="banner-link">
          <img src="${normalizeImagePath(b.image, './banner.jpeg')}" alt="${b.title || ''}" />
        </a>`).join('');
    }
  } catch (e) {
    console.error('Error rendering dynamic content', e);
  }

  // Observe items for reveal animations
  observeRevealItems();
});
