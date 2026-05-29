// Premium admin panel script with direct image upload and server-side CRUD integration
(function(){
  const DEFAULT_PASS = 'admin123';
  
  // Dashboard & Auth DOM Elements
  const loginBox = document.getElementById('loginBox');
  const panel = document.getElementById('panel');
  const loginBtn = document.getElementById('loginBtn');
  const adminPassInput = document.getElementById('adminPass');
  const loginMsg = document.getElementById('loginMsg');
  const logoutBtn = document.getElementById('logoutBtn');
  const openSiteBtn = document.getElementById('openSiteBtn');
  const navControls = document.getElementById('navControls');
  
  // Stats DOM Counters
  const statCategoriesCount = document.getElementById('statCategoriesCount');
  const statRestaurantsCount = document.getElementById('statRestaurantsCount');
  const statBannersCount = document.getElementById('statBannersCount');
  
  // Database State Variables
  let navLogoState = './rect_logo.jpeg';
  let categoriesState = [];
  let restaurantsState = [];
  let bannersState = [];

  // Table Body Containers
  const categoriesTableBody = document.getElementById('categoriesTableBody');
  const restaurantsTableBody = document.getElementById('restaurantsTableBody');
  const bannersTableBody = document.getElementById('bannersTableBody');

  // Modal Control Objects (Bootstrap Modals)
  let categoryModal, restaurantModal, bannerModal;

  // Initialize Bootstrap Modal instances
  function initModals() {
    categoryModal = new bootstrap.Modal(document.getElementById('categoryModal'));
    restaurantModal = new bootstrap.Modal(document.getElementById('restaurantModal'));
    bannerModal = new bootstrap.Modal(document.getElementById('bannerModal'));
  }

  // Load active data from server
  async function loadServerData() {
    try {
      const response = await fetch('/api/data');
      if (response.ok) {
        const data = await response.json();
        navLogoState = data.navLogo || './rect_logo.jpeg';
        categoriesState = data.categories || [];
        restaurantsState = data.restaurants || [];
        bannersState = data.banners || [];
        
        // Also cache in localStorage for backward compatibility & fallback
        localStorage.setItem('navLogo', navLogoState);
        localStorage.setItem('categories', JSON.stringify(categoriesState));
        localStorage.setItem('restaurants', JSON.stringify(restaurantsState));
        localStorage.setItem('banners', JSON.stringify(bannersState));

        updateStats();
        renderDashboard();
      } else {
        throw new Error('Server data fetch failed');
      }
    } catch (err) {
      console.warn('Error fetching server data, falling back to local cache:', err);
      // Fallback
      navLogoState = localStorage.getItem('navLogo') || './rect_logo.jpeg';
      try {
        categoriesState = JSON.parse(localStorage.getItem('categories')) || [];
        restaurantsState = JSON.parse(localStorage.getItem('restaurants')) || [];
        bannersState = JSON.parse(localStorage.getItem('banners')) || [];
      } catch (e) {
        console.error('Error parsing local storage fallback data', e);
      }
      updateStats();
      renderDashboard();
    }
  }

  // Save state update to server
  async function saveStateToServer(payload) {
    try {
      const response = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Re-load to ensure absolute parity
          await loadServerData();
          return true;
        }
      }
      throw new Error('Save operation failed on server');
    } catch (err) {
      console.error('Error saving state to server, caching in localStorage only:', err);
      // Fallback: save locally
      if (payload.navLogo) localStorage.setItem('navLogo', payload.navLogo);
      if (payload.categories) localStorage.setItem('categories', JSON.stringify(payload.categories));
      if (payload.restaurants) localStorage.setItem('restaurants', JSON.stringify(payload.restaurants));
      if (payload.banners) localStorage.setItem('banners', JSON.stringify(payload.banners));
      
      // Update local memory and re-render
      if (payload.navLogo) navLogoState = payload.navLogo;
      if (payload.categories) categoriesState = payload.categories;
      if (payload.restaurants) restaurantsState = payload.restaurants;
      if (payload.banners) bannersState = payload.banners;
      
      updateStats();
      renderDashboard();
      return false;
    }
  }

  // Update KPI metric counters
  function updateStats() {
    if (statCategoriesCount) statCategoriesCount.textContent = categoriesState.length;
    if (statRestaurantsCount) statRestaurantsCount.textContent = restaurantsState.length;
    if (statBannersCount) statBannersCount.textContent = bannersState.length;
  }

  // Helper to normalize local or web image paths
  function normalizeImagePath(path, fallback) {
    if (!path || path.trim() === '') return fallback;
    const p = path.trim();
    if (p.startsWith('http://') || p.startsWith('https://') || p.startsWith('./') || p.startsWith('/') || p.startsWith('data:')) {
      return p;
    }
    return './' + p;
  }

  // Render list data rows
  function renderDashboard() {
    // Logo render
    const logoPreview = document.getElementById('navLogoPreview');
    const logoFormPreview = document.getElementById('navLogoFormPreview');
    if (logoPreview) logoPreview.src = normalizeImagePath(navLogoState, './rect_logo.jpeg');
    if (logoFormPreview) logoFormPreview.src = normalizeImagePath(navLogoState, './rect_logo.jpeg');

    // Render Categories
    categoriesTableBody.innerHTML = '';
    categoriesState.forEach((cat, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <img src="${normalizeImagePath(cat.image, './rect_logo.jpeg')}" class="table-thumbnail" alt="${cat.name}">
        </td>
        <td>
          <span class="fw-semibold text-dark">${cat.name}</span>
        </td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1 rounded-pill px-3 py-1 text-nowrap" data-type="edit-cat" data-i="${index}">
            <i class="ri-edit-line"></i> Edit
          </button>
          <button class="btn btn-sm btn-outline-danger rounded-pill px-3 py-1 text-nowrap" data-type="del-cat" data-i="${index}">
            <i class="ri-delete-bin-line"></i> Delete
          </button>
        </td>
      `;
      categoriesTableBody.appendChild(tr);
    });

    // Render Restaurants
    restaurantsTableBody.innerHTML = '';
    restaurantsState.forEach((rest, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <img src="${normalizeImagePath(rest.image, './rect_logo.jpeg')}" class="table-thumbnail" alt="${rest.name}">
        </td>
        <td>
          <span class="fw-semibold text-dark d-block">${rest.name}</span>
        </td>
        <td>
          <span class="text-secondary small d-block">${rest.cuisine}</span>
        </td>
        <td>
          <div class="d-flex align-items-center gap-2 flex-wrap small">
            <span class="badge bg-success-subtle text-success"><i class="ri-time-line"></i> ${rest.time} mins</span>
            <span class="badge bg-warning-subtle text-warning-emphasis"><i class="ri-star-fill"></i> ${rest.rating}</span>
            <span class="badge bg-danger-subtle text-danger"><i class="ri-percent-line"></i> ${rest.offer}% OFF</span>
            <span class="badge bg-secondary-subtle text-secondary">${rest.price}</span>
          </div>
        </td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1 rounded-pill px-3 py-1 text-nowrap" data-type="edit-rest" data-i="${index}">
            <i class="ri-edit-line"></i> Edit
          </button>
          <button class="btn btn-sm btn-outline-danger rounded-pill px-3 py-1 text-nowrap" data-type="del-rest" data-i="${index}">
            <i class="ri-delete-bin-line"></i> Delete
          </button>
        </td>
      `;
      restaurantsTableBody.appendChild(tr);
    });

    // Render Banners
    bannersTableBody.innerHTML = '';
    bannersState.forEach((ban, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <img src="${normalizeImagePath(ban.image, './banner.jpeg')}" class="table-banner-thumbnail" alt="${ban.title}">
        </td>
        <td>
          <span class="fw-semibold text-dark d-block">${ban.title || '(No Title)'}</span>
        </td>
        <td>
          <span class="text-secondary text-truncate d-block small" style="max-width: 250px;">${ban.link || '(No Link)'}</span>
        </td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1 rounded-pill px-3 py-1 text-nowrap" data-type="edit-ban" data-i="${index}">
            <i class="ri-edit-line"></i> Edit
          </button>
          <button class="btn btn-sm btn-outline-danger rounded-pill px-3 py-1 text-nowrap" data-type="del-ban" data-i="${index}">
            <i class="ri-delete-bin-line"></i> Delete
          </button>
        </td>
      `;
      bannersTableBody.appendChild(tr);
    });
  }

  // Handle table clicks (Delegated Edit / Delete Actions)
  function handleListClick(e) {
    const btn = e.target.closest('[data-type]');
    if(!btn) return;
    const type = btn.getAttribute('data-type');
    const index = Number(btn.getAttribute('data-i'));
    
    if(type === 'edit-cat') triggerEditCategory(index);
    if(type === 'del-cat') deleteCategory(index);
    
    if(type === 'edit-rest') triggerEditRestaurant(index);
    if(type === 'del-rest') deleteRestaurant(index);
    
    if(type === 'edit-ban') triggerEditBanner(index);
    if(type === 'del-ban') deleteBanner(index);
  }

  // Background Image Upload Function
  async function uploadImageToServer(fileInput, spinnerEl, previewEl, placeholderEl, hiddenUrlInput) {
    const file = fileInput.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    if (spinnerEl) spinnerEl.style.display = 'block';
    if (placeholderEl) placeholderEl.style.display = 'none';
    if (previewEl) previewEl.style.display = 'none';

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const result = await response.json();
      if (result.success) {
        if (hiddenUrlInput) hiddenUrlInput.value = result.url;
        if (previewEl) {
          previewEl.src = result.url;
          previewEl.style.display = 'block';
        }
      } else {
        alert('Image upload failed: ' + (result.error || 'Unknown error'));
        if (placeholderEl) placeholderEl.style.display = 'block';
      }
    } catch (err) {
      console.error('Error uploading image:', err);
      alert('Error connecting to upload server. Check backend connection.');
      if (placeholderEl) placeholderEl.style.display = 'block';
    } finally {
      if (spinnerEl) spinnerEl.style.display = 'none';
    }
  }

  // CATEGORY OPERATIONS
  function triggerAddCategory() {
    document.getElementById('categoryModalLabel').innerHTML = '<i class="ri-grid-fill me-1"></i> Add Category';
    document.getElementById('catIndex').value = '';
    document.getElementById('catName').value = '';
    document.getElementById('catImageUrl').value = '';
    document.getElementById('catImageFile').value = '';
    document.getElementById('catImagePreview').style.display = 'none';
    document.getElementById('catUploadPlaceholder').style.display = 'block';
    categoryModal.show();
  }

  function triggerEditCategory(index) {
    const cat = categoriesState[index];
    document.getElementById('categoryModalLabel').innerHTML = '<i class="ri-grid-fill me-1"></i> Edit Category';
    document.getElementById('catIndex').value = index;
    document.getElementById('catName').value = cat.name;
    document.getElementById('catImageUrl').value = cat.image || '';
    document.getElementById('catImageFile').value = '';
    
    if (cat.image) {
      const preview = document.getElementById('catImagePreview');
      preview.src = normalizeImagePath(cat.image, './rect_logo.jpeg');
      preview.style.display = 'block';
      document.getElementById('catUploadPlaceholder').style.display = 'none';
    } else {
      document.getElementById('catImagePreview').style.display = 'none';
      document.getElementById('catUploadPlaceholder').style.display = 'block';
    }
    categoryModal.show();
  }

  async function saveCategory() {
    const name = document.getElementById('catName').value.trim();
    const image = document.getElementById('catImageUrl').value.trim();
    const indexStr = document.getElementById('catIndex').value;
    
    if (!name) {
      alert('Please enter a category name');
      return;
    }

    const updatedCategories = [...categoriesState];
    const item = { name, image };

    if (indexStr === '') {
      // Create new
      updatedCategories.push(item);
    } else {
      // Edit existing
      updatedCategories[Number(indexStr)] = item;
    }

    const success = await saveStateToServer({ categories: updatedCategories });
    if (success) {
      categoryModal.hide();
    }
  }

  async function deleteCategory(index) {
    if (!confirm('Are you sure you want to delete this category?')) return;
    const updatedCategories = [...categoriesState];
    updatedCategories.splice(index, 1);
    await saveStateToServer({ categories: updatedCategories });
  }


  // RESTAURANT OPERATIONS
  function triggerAddRestaurant() {
    document.getElementById('restaurantModalLabel').innerHTML = '<i class="ri-store-2-fill me-1"></i> Add Restaurant';
    document.getElementById('restIndex').value = '';
    document.getElementById('restName').value = '';
    document.getElementById('restCuisine').value = '';
    document.getElementById('restTime').value = '25-35';
    document.getElementById('restRating').value = '4.0';
    document.getElementById('restOffer').value = '0';
    document.getElementById('restPrice').value = '₹₹';
    document.getElementById('restImageUrl').value = '';
    document.getElementById('restImageFile').value = '';
    document.getElementById('restImagePreview').style.display = 'none';
    document.getElementById('restUploadPlaceholder').style.display = 'block';
    restaurantModal.show();
  }

  function triggerEditRestaurant(index) {
    const rest = restaurantsState[index];
    document.getElementById('restaurantModalLabel').innerHTML = '<i class="ri-store-2-fill me-1"></i> Edit Restaurant';
    document.getElementById('restIndex').value = index;
    document.getElementById('restName').value = rest.name;
    document.getElementById('restCuisine').value = rest.cuisine || '';
    document.getElementById('restTime').value = rest.time || '25-35';
    document.getElementById('restRating').value = rest.rating || '4.0';
    document.getElementById('restOffer').value = rest.offer || '0';
    document.getElementById('restPrice').value = rest.price || '₹₹';
    document.getElementById('restImageUrl').value = rest.image || '';
    document.getElementById('restImageFile').value = '';
    
    if (rest.image) {
      const preview = document.getElementById('restImagePreview');
      preview.src = normalizeImagePath(rest.image, './rect_logo.jpeg');
      preview.style.display = 'block';
      document.getElementById('restUploadPlaceholder').style.display = 'none';
    } else {
      document.getElementById('restImagePreview').style.display = 'none';
      document.getElementById('restUploadPlaceholder').style.display = 'block';
    }
    restaurantModal.show();
  }

  async function saveRestaurant() {
    const name = document.getElementById('restName').value.trim();
    const cuisine = document.getElementById('restCuisine').value.trim();
    const time = document.getElementById('restTime').value.trim();
    const rating = document.getElementById('restRating').value.trim();
    const offer = document.getElementById('restOffer').value.trim();
    const price = document.getElementById('restPrice').value;
    const image = document.getElementById('restImageUrl').value.trim();
    const indexStr = document.getElementById('restIndex').value;

    if (!name) {
      alert('Please enter restaurant name');
      return;
    }

    const updatedRestaurants = [...restaurantsState];
    const item = { name, cuisine, time, rating, offer, price, image };

    if (indexStr === '') {
      updatedRestaurants.push(item);
    } else {
      updatedRestaurants[Number(indexStr)] = item;
    }

    const success = await saveStateToServer({ restaurants: updatedRestaurants });
    if (success) {
      restaurantModal.hide();
    }
  }

  async function deleteRestaurant(index) {
    if (!confirm('Are you sure you want to delete this restaurant?')) return;
    const updatedRestaurants = [...restaurantsState];
    updatedRestaurants.splice(index, 1);
    await saveStateToServer({ restaurants: updatedRestaurants });
  }


  // BANNER OPERATIONS
  function triggerAddBanner() {
    document.getElementById('bannerModalLabel').innerHTML = '<i class="ri-advertisement-fill me-1"></i> Add Banner';
    document.getElementById('bannerIndex').value = '';
    document.getElementById('bannerTitle').value = '';
    document.getElementById('bannerLink').value = '';
    document.getElementById('bannerImageUrl').value = '';
    document.getElementById('bannerImageFile').value = '';
    document.getElementById('bannerImagePreview').style.display = 'none';
    document.getElementById('bannerUploadPlaceholder').style.display = 'block';
    bannerModal.show();
  }

  function triggerEditBanner(index) {
    const ban = bannersState[index];
    document.getElementById('bannerModalLabel').innerHTML = '<i class="ri-advertisement-fill me-1"></i> Edit Banner';
    document.getElementById('bannerIndex').value = index;
    document.getElementById('bannerTitle').value = ban.title || '';
    document.getElementById('bannerLink').value = ban.link || '';
    document.getElementById('bannerImageUrl').value = ban.image || '';
    document.getElementById('bannerImageFile').value = '';
    
    if (ban.image) {
      const preview = document.getElementById('bannerImagePreview');
      preview.src = normalizeImagePath(ban.image, './banner.jpeg');
      preview.style.display = 'block';
      document.getElementById('bannerUploadPlaceholder').style.display = 'none';
    } else {
      document.getElementById('bannerImagePreview').style.display = 'none';
      document.getElementById('bannerUploadPlaceholder').style.display = 'block';
    }
    bannerModal.show();
  }

  async function saveBanner() {
    const title = document.getElementById('bannerTitle').value.trim();
    const link = document.getElementById('bannerLink').value.trim();
    const image = document.getElementById('bannerImageUrl').value.trim();
    const indexStr = document.getElementById('bannerIndex').value;

    if (!image) {
      alert('Please upload a banner image first');
      return;
    }

    const updatedBanners = [...bannersState];
    const item = { title, link, image };

    if (indexStr === '') {
      updatedBanners.push(item);
    } else {
      updatedBanners[Number(indexStr)] = item;
    }

    const success = await saveStateToServer({ banners: updatedBanners });
    if (success) {
      bannerModal.hide();
    }
  }

  async function deleteBanner(index) {
    if (!confirm('Are you sure you want to delete this banner?')) return;
    const updatedBanners = [...bannersState];
    updatedBanners.splice(index, 1);
    await saveStateToServer({ banners: updatedBanners });
  }

  // Active Event Wire-up
  function initEvents() {
    // Auth & Navigation
    loginBtn.addEventListener('click', handleLogin);
    adminPassInput.addEventListener('keypress', (e) => { if(e.key==='Enter') handleLogin(); });
    logoutBtn.addEventListener('click', handleLogout);
    openSiteBtn.addEventListener('click', () => { window.open('index.html', '_blank') });
    
    // Reset defaults trigger
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        if(!confirm('Reset all server database items back to original factory defaults? This cannot be undone.')) return;
        
        // Factory defaults mapping matching server initialization
        const factoryDefaults = {
          navLogo: './rect_logo.jpeg',
          categories: [
            { name: 'Biryani', image: './879092970fe224f734b11609174f6b95.jpg' },
            { name: 'pizza', image: './pizza.jpg' },
            { name: 'Burger', image: './burger.jpg' },
            { name: 'chinese', image: './chinese.jpg' },
            { name: 'Indian', image: './indian.jpg' }
          ],
          restaurants: [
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
          ],
          banners: [
            { title: 'Banner 1', image: './img1.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' },
            { title: 'Banner 2', image: './img2.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' },
            { title: 'Banner 3', image: './img3.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' }
          ]
        };

        const success = await saveStateToServer(factoryDefaults);
        if (success) {
          alert('Database reset to defaults successfully!');
        }
      });
    }

    // Modal Trigger Buttons
    document.getElementById('addCategoryBtn').addEventListener('click', triggerAddCategory);
    document.getElementById('addRestaurantBtn').addEventListener('click', triggerAddRestaurant);
    document.getElementById('addBannerBtn').addEventListener('click', triggerAddBanner);

    // Save triggers
    document.getElementById('saveCategoryBtn').addEventListener('click', saveCategory);
    document.getElementById('saveRestaurantBtn').addEventListener('click', saveRestaurant);
    document.getElementById('saveBannerBtn').addEventListener('click', saveBanner);

    // Delegate row controls
    categoriesTableBody.addEventListener('click', handleListClick);
    restaurantsTableBody.addEventListener('click', handleListClick);
    bannersTableBody.addEventListener('click', handleListClick);

    // Image Upload background event attachments
    
    // Category Upload File
    document.getElementById('catImageFile').addEventListener('change', function() {
      uploadImageToServer(
        this,
        document.getElementById('catUploadStatus'),
        document.getElementById('catImagePreview'),
        document.getElementById('catUploadPlaceholder'),
        document.getElementById('catImageUrl')
      );
    });

    // Restaurant Upload File
    document.getElementById('restImageFile').addEventListener('change', function() {
      uploadImageToServer(
        this,
        document.getElementById('restUploadStatus'),
        document.getElementById('restImagePreview'),
        document.getElementById('restUploadPlaceholder'),
        document.getElementById('restImageUrl')
      );
    });

    // Banner Upload File
    document.getElementById('bannerImageFile').addEventListener('change', function() {
      uploadImageToServer(
        this,
        document.getElementById('bannerUploadStatus'),
        document.getElementById('bannerImagePreview'),
        document.getElementById('bannerUploadPlaceholder'),
        document.getElementById('bannerImageUrl')
      );
    });

    // Logo Upload File
    const navLogoUpload = document.getElementById('navLogoUpload');
    if (navLogoUpload) {
      navLogoUpload.addEventListener('change', async function() {
        const file = this.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('image', file);

        try {
          const logoFormPreview = document.getElementById('navLogoFormPreview');
          if(logoFormPreview) logoFormPreview.style.opacity = '0.5';

          const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          });
          const result = await response.json();
          if (result.success) {
            navLogoState = result.url;
            await saveStateToServer({ navLogo: result.url });
            alert('Navigation logo updated successfully!');
          } else {
            alert('Upload failed: ' + (result.error || 'Unknown error'));
          }
        } catch (err) {
          console.error('Error uploading logo:', err);
          alert('Error connecting to upload server.');
        } finally {
          const logoFormPreview = document.getElementById('navLogoFormPreview');
          if(logoFormPreview) logoFormPreview.style.opacity = '1';
        }
      });
    }
  }

  // Auth logins
  function handleLogin(){
    const pass = adminPassInput.value || '';
    const saved = localStorage.getItem('adminPassword') || DEFAULT_PASS;
    if(pass === saved){
      loginBox.style.display = 'none';
      panel.style.display = 'block';
      navControls.removeAttribute('style'); // show logout and visit site
      loginMsg.style.display = 'none';
      loadServerData();
    } else {
      loginMsg.style.display = 'block';
      loginMsg.innerHTML = '<i class="ri-error-warning-line me-1"></i> Invalid administrative password';
    }
  }

  function handleLogout(){
    panel.style.display = 'none';
    loginBox.style.display = 'block';
    navControls.setAttribute('style', 'display:none !important;'); // hide logout and visit site
    adminPassInput.value = '';
  }

  // Initialize
  initModals();
  initEvents();
  
})();