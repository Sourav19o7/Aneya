/**
 * Aneya Ghee - Shopify Theme JavaScript
 * Premium Ghee Brand - Pure, Traditional, Authentic
 */

(function() {
  'use strict';

  // ==========================================================================
  // Utility Functions
  // ==========================================================================

  /**
   * Debounce function execution
   */
  function debounce(fn, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /**
   * Fetch wrapper with error handling
   */
  async function fetchJSON(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Format money according to Shopify settings
   */
  function formatMoney(cents, format = '{{amount}}') {
    const value = (cents / 100).toFixed(2);
    return format.replace('{{amount}}', value).replace('{{amount_no_decimals}}', Math.floor(cents / 100));
  }

  // ==========================================================================
  // Mobile Navigation
  // ==========================================================================

  function initMobileNav() {
    const menuToggle = document.querySelector('[data-menu-toggle]');
    const menuClose = document.querySelector('[data-menu-close]');
    const mobileNav = document.querySelector('[data-mobile-nav]');

    if (!menuToggle || !mobileNav) return;

    function openMenu() {
      mobileNav.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeMenu() {
      mobileNav.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    menuToggle.addEventListener('click', openMenu);

    if (menuClose) {
      menuClose.addEventListener('click', closeMenu);
    }

    // Close on backdrop click
    mobileNav.addEventListener('click', (e) => {
      if (e.target === mobileNav) {
        closeMenu();
      }
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        closeMenu();
      }
    });
  }

  // ==========================================================================
  // Search Drawer
  // ==========================================================================

  function initSearchDrawer() {
    const searchToggle = document.querySelector('[data-search-toggle]');
    const searchClose = document.querySelector('[data-search-close]');
    const searchDrawer = document.querySelector('[data-search-drawer]');

    if (!searchToggle || !searchDrawer) return;

    function openSearch() {
      searchDrawer.classList.add('is-open');
      const input = searchDrawer.querySelector('input');
      if (input) {
        setTimeout(() => input.focus(), 300);
      }
    }

    function closeSearch() {
      searchDrawer.classList.remove('is-open');
    }

    searchToggle.addEventListener('click', openSearch);

    if (searchClose) {
      searchClose.addEventListener('click', closeSearch);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchDrawer.classList.contains('is-open')) {
        closeSearch();
      }
    });
  }

  // ==========================================================================
  // Cart Drawer
  // ==========================================================================

  function initCartDrawer() {
    const cartToggle = document.querySelector('[data-cart-toggle]');
    const cartDrawer = document.querySelector('[data-cart-drawer]');
    const cartClose = document.querySelectorAll('[data-cart-drawer-close]');

    if (!cartToggle || !cartDrawer) return;

    function openCart(e) {
      e.preventDefault();
      cartDrawer.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeCart() {
      cartDrawer.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    cartToggle.addEventListener('click', openCart);

    cartClose.forEach(btn => {
      btn.addEventListener('click', closeCart);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && cartDrawer.classList.contains('is-open')) {
        closeCart();
      }
    });

    // Initialize cart functionality
    initCartQuantity();
    initCartRemove();
  }

  // ==========================================================================
  // Cart Functionality
  // ==========================================================================

  async function updateCart(updates) {
    try {
      const response = await fetchJSON('/cart/update.js', {
        method: 'POST',
        body: JSON.stringify({ updates })
      });

      updateCartUI(response);
      return response;
    } catch (error) {
      console.error('Error updating cart:', error);
      throw error;
    }
  }

  async function addToCart(id, quantity = 1) {
    try {
      const response = await fetchJSON('/cart/add.js', {
        method: 'POST',
        body: JSON.stringify({
          items: [{ id, quantity }]
        })
      });

      // Fetch updated cart
      const cart = await fetchJSON('/cart.js');
      updateCartUI(cart);

      // Open cart drawer
      const cartDrawer = document.querySelector('[data-cart-drawer]');
      if (cartDrawer) {
        cartDrawer.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      }

      return response;
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  }

  async function removeFromCart(key) {
    try {
      const response = await fetchJSON('/cart/change.js', {
        method: 'POST',
        body: JSON.stringify({
          id: key,
          quantity: 0
        })
      });

      updateCartUI(response);
      return response;
    } catch (error) {
      console.error('Error removing from cart:', error);
      throw error;
    }
  }

  function updateCartUI(cart) {
    // Update cart count
    const cartCounts = document.querySelectorAll('[data-cart-count]');
    cartCounts.forEach(el => {
      el.textContent = cart.item_count;
      el.classList.toggle('is-hidden', cart.item_count === 0);
    });

    // Update subtotal
    const subtotals = document.querySelectorAll('[data-cart-subtotal]');
    subtotals.forEach(el => {
      el.textContent = formatMoney(cart.total_price);
    });

    // Refresh cart drawer items if visible
    refreshCartDrawer();
  }

  async function refreshCartDrawer() {
    const cartDrawer = document.querySelector('[data-cart-drawer]');
    if (!cartDrawer) return;

    try {
      const response = await fetch('/?sections=cart-drawer');
      const sections = await response.json();

      // If using section rendering API, update the drawer content
      const itemsContainer = cartDrawer.querySelector('[data-cart-drawer-items]');
      if (itemsContainer && sections['cart-drawer']) {
        const temp = document.createElement('div');
        temp.innerHTML = sections['cart-drawer'];
        const newItems = temp.querySelector('[data-cart-drawer-items]');
        if (newItems) {
          itemsContainer.innerHTML = newItems.innerHTML;
          initCartQuantity();
          initCartRemove();
        }
      }
    } catch (error) {
      // Fallback: reload the page
      console.log('Section rendering not available, using fallback');
    }
  }

  function initCartQuantity() {
    document.querySelectorAll('[data-quantity-minus]').forEach(btn => {
      btn.addEventListener('click', handleQuantityChange);
    });

    document.querySelectorAll('[data-quantity-plus]').forEach(btn => {
      btn.addEventListener('click', handleQuantityChange);
    });

    document.querySelectorAll('[data-quantity-input]').forEach(input => {
      input.addEventListener('change', handleQuantityInput);
    });
  }

  function handleQuantityChange(e) {
    const btn = e.currentTarget;
    const isDecrease = btn.hasAttribute('data-quantity-minus');
    const wrapper = btn.closest('.cart__quantity-wrapper, .cart-drawer__item-quantity, .product__quantity-wrapper');
    const input = wrapper?.querySelector('input, [data-quantity-input]') ||
                  wrapper?.querySelector('.cart-drawer__quantity-value');

    if (!input) return;

    let currentValue = parseInt(input.value || input.textContent) || 1;
    let newValue = isDecrease ? currentValue - 1 : currentValue + 1;
    newValue = Math.max(0, newValue);

    if (input.tagName === 'INPUT') {
      input.value = newValue;
      input.dispatchEvent(new Event('change'));
    } else {
      input.textContent = newValue;

      // For cart drawer, update cart
      const cartItem = btn.closest('[data-cart-item]');
      if (cartItem) {
        const key = cartItem.dataset.cartItem;
        updateCartItem(key, newValue);
      }
    }
  }

  function handleQuantityInput(e) {
    const input = e.target;
    const cartItem = input.closest('[data-cart-item]');

    if (cartItem) {
      const key = cartItem.dataset.cartItem;
      const quantity = parseInt(input.value) || 0;
      updateCartItem(key, quantity);
    }
  }

  const updateCartItem = debounce(async (key, quantity) => {
    try {
      const response = await fetchJSON('/cart/change.js', {
        method: 'POST',
        body: JSON.stringify({
          id: key,
          quantity: quantity
        })
      });

      updateCartUI(response);
    } catch (error) {
      console.error('Error updating cart item:', error);
    }
  }, 300);

  function initCartRemove() {
    document.querySelectorAll('[data-remove-item]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const cartItem = btn.closest('[data-cart-item]');
        if (cartItem) {
          const key = cartItem.dataset.cartItem;
          await removeFromCart(key);
        }
      });
    });
  }

  // ==========================================================================
  // Quick Add to Cart
  // ==========================================================================

  function initQuickAdd() {
    document.querySelectorAll('[data-quick-add]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const variantId = btn.dataset.quickAdd;

        btn.disabled = true;
        btn.textContent = 'Adding...';

        try {
          await addToCart(variantId);
          btn.textContent = 'Added!';
          setTimeout(() => {
            btn.textContent = 'Add to cart';
            btn.disabled = false;
          }, 2000);
        } catch (error) {
          btn.textContent = 'Error';
          setTimeout(() => {
            btn.textContent = 'Add to cart';
            btn.disabled = false;
          }, 2000);
        }
      });
    });
  }

  // ==========================================================================
  // Product Page
  // ==========================================================================

  function initProductPage() {
    const productSection = document.querySelector('.product');
    if (!productSection) return;

    initProductGallery();
    initProductVariants();
    initProductForm();
  }

  function initProductGallery() {
    const thumbs = document.querySelectorAll('[data-thumb]');
    const mediaItems = document.querySelectorAll('[data-media-id]');

    if (thumbs.length === 0) return;

    thumbs.forEach(thumb => {
      thumb.addEventListener('click', () => {
        const mediaId = thumb.dataset.thumb;

        // Update active states
        thumbs.forEach(t => t.classList.remove('is-active'));
        thumb.classList.add('is-active');

        mediaItems.forEach(item => {
          item.classList.toggle('is-active', item.dataset.mediaId === mediaId);
        });
      });
    });
  }

  function initProductVariants() {
    const variantInputs = document.querySelectorAll('.product__option-input, .product__option-select');
    const productJson = document.querySelector('[data-product-json]');

    if (variantInputs.length === 0 || !productJson) return;

    let product;
    try {
      product = JSON.parse(productJson.textContent);
    } catch (e) {
      return;
    }

    function updateVariant() {
      const selectedOptions = [];
      document.querySelectorAll('.product__option').forEach(optionGroup => {
        const selected = optionGroup.querySelector('input:checked, select');
        if (selected) {
          selectedOptions.push(selected.value);
        }
      });

      // Find matching variant
      const variant = product.variants.find(v => {
        return v.options.every((opt, i) => opt === selectedOptions[i]);
      });

      if (variant) {
        updateVariantUI(variant);
      }
    }

    function updateVariantUI(variant) {
      // Update hidden input
      const variantInput = document.querySelector('[name="id"]');
      if (variantInput) {
        variantInput.value = variant.id;
      }

      // Update price
      const priceBlock = document.querySelector('.product__price-block');
      if (priceBlock) {
        const priceHtml = `
          <div class="price${variant.compare_at_price > variant.price ? ' price--on-sale' : ''}">
            ${variant.compare_at_price > variant.price ?
              `<span class="price__compare"><s>${formatMoney(variant.compare_at_price)}</s></span>` :
              ''}
            <span class="price__regular${variant.compare_at_price > variant.price ? ' price__regular--sale' : ''}">
              ${formatMoney(variant.price)}
            </span>
          </div>
        `;
        priceBlock.innerHTML = priceHtml;
      }

      // Update add to cart button
      const addToCartBtn = document.querySelector('.product__add-to-cart');
      if (addToCartBtn) {
        addToCartBtn.disabled = !variant.available;
        addToCartBtn.textContent = variant.available ? 'Add to cart' : 'Sold out';
      }

      // Update URL
      if (history.replaceState) {
        const url = new URL(window.location);
        url.searchParams.set('variant', variant.id);
        history.replaceState({}, '', url);
      }

      // Update SKU
      const skuEl = document.querySelector('.product__sku-value');
      if (skuEl && variant.sku) {
        skuEl.textContent = variant.sku;
      }
    }

    variantInputs.forEach(input => {
      input.addEventListener('change', updateVariant);
    });
  }

  function initProductForm() {
    const form = document.querySelector('[data-product-form]');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(form);
      const variantId = formData.get('id');
      const quantity = parseInt(formData.get('quantity')) || 1;

      const submitBtn = form.querySelector('[type="submit"]');
      const originalText = submitBtn.textContent;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Adding...';

      try {
        await addToCart(variantId, quantity);
        submitBtn.textContent = 'Added!';
        setTimeout(() => {
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
        }, 2000);
      } catch (error) {
        submitBtn.textContent = 'Error';
        setTimeout(() => {
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
        }, 2000);
      }
    });
  }

  // ==========================================================================
  // Collection Filtering
  // ==========================================================================

  function initCollectionFilters() {
    const filterToggle = document.querySelector('[data-filter-toggle]');
    const filterSidebar = document.querySelector('[data-filter-sidebar]');
    const filterClose = document.querySelector('[data-filter-close]');
    const sortSelect = document.querySelector('[data-sort-by]');
    const filterForm = document.querySelector('[data-filter-form]');

    // Mobile filter toggle
    if (filterToggle && filterSidebar) {
      filterToggle.addEventListener('click', () => {
        filterSidebar.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      });
    }

    if (filterClose && filterSidebar) {
      filterClose.addEventListener('click', () => {
        filterSidebar.classList.remove('is-open');
        document.body.style.overflow = '';
      });
    }

    // Sort change
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        const url = new URL(window.location);
        url.searchParams.set('sort_by', sortSelect.value);
        window.location = url;
      });
    }

    // Filter form submission
    if (filterForm) {
      filterForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const formData = new FormData(filterForm);
        const url = new URL(window.location.pathname, window.location.origin);

        for (const [key, value] of formData.entries()) {
          if (value) {
            url.searchParams.append(key, value);
          }
        }

        window.location = url;
      });
    }
  }

  // ==========================================================================
  // Testimonials Slider
  // ==========================================================================

  function initTestimonialsSlider() {
    const sliders = document.querySelectorAll('[data-testimonials-slider]');

    sliders.forEach(slider => {
      const track = slider.querySelector('.testimonials__track');
      const dots = slider.querySelectorAll('[data-dot]');
      const prevBtn = slider.querySelector('[data-prev]');
      const nextBtn = slider.querySelector('[data-next]');

      if (!track) return;

      const items = track.children;
      let currentIndex = 0;
      const itemCount = items.length;

      function goToSlide(index) {
        currentIndex = Math.max(0, Math.min(index, itemCount - 1));
        const item = items[currentIndex];

        if (item) {
          track.scrollTo({
            left: item.offsetLeft - track.offsetLeft,
            behavior: 'smooth'
          });

          updateDots();
        }
      }

      function updateDots() {
        dots.forEach((dot, i) => {
          dot.classList.toggle('is-active', i === currentIndex);
        });
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));
      }

      dots.forEach(dot => {
        dot.addEventListener('click', () => {
          goToSlide(parseInt(dot.dataset.dot));
        });
      });

      // Update dots on scroll
      let scrollTimeout;
      track.addEventListener('scroll', () => {
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
          const scrollLeft = track.scrollLeft;
          for (let i = 0; i < items.length; i++) {
            if (items[i].offsetLeft - track.offsetLeft >= scrollLeft - 50) {
              currentIndex = i;
              break;
            }
          }
          updateDots();
        }, 50);
      });
    });
  }

  // ==========================================================================
  // Copy to Clipboard
  // ==========================================================================

  function initCopyToClipboard() {
    document.querySelectorAll('[data-copy-url]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const url = btn.dataset.copyUrl;

        try {
          await navigator.clipboard.writeText(url);

          // Show feedback
          const originalHtml = btn.innerHTML;
          btn.innerHTML = '<svg class="icon icon--small" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" stroke="currentColor" stroke-width="2" fill="none"/></svg>';

          setTimeout(() => {
            btn.innerHTML = originalHtml;
          }, 2000);
        } catch (err) {
          console.error('Failed to copy:', err);
        }
      });
    });
  }

  // ==========================================================================
  // Product Recommendations
  // ==========================================================================

  function initProductRecommendations() {
    const sections = document.querySelectorAll('[data-url]');

    sections.forEach(section => {
      const url = section.dataset.url;
      if (!url) return;

      fetch(url)
        .then(response => response.text())
        .then(text => {
          const html = document.createElement('div');
          html.innerHTML = text;
          const recommendations = html.querySelector('.product-recommendations');

          if (recommendations && recommendations.innerHTML.trim()) {
            section.innerHTML = recommendations.innerHTML;
            initQuickAdd(); // Reinitialize quick add for new products
          }
        })
        .catch(e => console.error('Error loading recommendations:', e));
    });
  }

  // ==========================================================================
  // Sticky Header
  // ==========================================================================

  function initStickyHeader() {
    const header = document.querySelector('.header');
    if (!header) return;

    let lastScroll = 0;
    const scrollThreshold = 100;

    window.addEventListener('scroll', () => {
      const currentScroll = window.pageYOffset;

      if (currentScroll > scrollThreshold) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.remove('is-scrolled');
      }

      lastScroll = currentScroll;
    }, { passive: true });
  }

  // ==========================================================================
  // Form Validation
  // ==========================================================================

  function initFormValidation() {
    const forms = document.querySelectorAll('form[data-validate]');

    forms.forEach(form => {
      form.addEventListener('submit', (e) => {
        const requiredFields = form.querySelectorAll('[required]');
        let isValid = true;

        requiredFields.forEach(field => {
          if (!field.value.trim()) {
            isValid = false;
            field.classList.add('is-error');
          } else {
            field.classList.remove('is-error');
          }

          // Email validation
          if (field.type === 'email' && field.value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(field.value)) {
              isValid = false;
              field.classList.add('is-error');
            }
          }
        });

        if (!isValid) {
          e.preventDefault();
        }
      });
    });
  }

  // ==========================================================================
  // Initialize
  // ==========================================================================

  function init() {
    initMobileNav();
    initSearchDrawer();
    initCartDrawer();
    initQuickAdd();
    initProductPage();
    initCollectionFilters();
    initTestimonialsSlider();
    initCopyToClipboard();
    initProductRecommendations();
    initStickyHeader();
    initFormValidation();
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose functions globally for use in Liquid
  window.Aneya = {
    addToCart,
    updateCart,
    removeFromCart,
    formatMoney
  };

})();
