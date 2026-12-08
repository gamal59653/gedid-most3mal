
/* =========================================
   جديد ومستعمل - التطبيق الرئيسي
========================================= */

(() => {
  "use strict";

  const STORAGE_ADS = "gedid_mosta3mal_ads";
  const STORAGE_FAVORITES = "gedid_mosta3mal_favorites";

  const data = window.APP_DATA || {
    categories: [],
    governorates: [],
    sampleAds: []
  };

  let ads = loadData(STORAGE_ADS, null);
  let favorites = loadData(STORAGE_FAVORITES, []);

  if (!Array.isArray(ads)) {
    ads = [...data.sampleAds];
    saveData(STORAGE_ADS, ads);
  }

  if (!Array.isArray(favorites)) favorites = [];

  let currentCategory = "all";
  let currentFilter = "all";
  let searchText = "";
  let selectedImages = [];

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  function loadData(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (error) {
      console.error("تعذر قراءة البيانات:", error);
      return fallback;
    }
  }

  function saveData(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("تعذر حفظ البيانات:", error);
      showToast("مساحة التخزين ممتلئة. حاول استخدام صور أصغر.");
      return false;
    }
  }

  function formatPrice(price) {
    return Number(price || 0).toLocaleString("ar-EG") + " جنيه";
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function getCategoryName(id) {
    const category = data.categories.find(item => item.id === id);
    return category ? category.ar : "أخرى";
  }

  function showToast(message) {
    const toast = $("#toast");

    if (!toast) {
      alert(message);
      return;
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2500);
  }

  function renderAds() {
    const container = $("#adsContainer");
    if (!container) return;

    let results = [...ads];

    if (currentCategory !== "all") {
      results = results.filter(ad => ad.category === currentCategory);
    }

    if (currentFilter === "new") {
      results = results.filter(ad => ad.condition === "جديد");
    } else if (currentFilter === "used") {
      results = results.filter(ad => ad.condition === "مستعمل");
    } else if (currentFilter === "favorites") {
      results = results.filter(ad => favorites.includes(ad.id));
    }

    if (searchText) {
      const query = searchText.toLowerCase();

      results = results.filter(ad => {
        const text = [
          ad.title,
          ad.description,
          ad.governorate,
          ad.area,
          getCategoryName(ad.category)
        ].join(" ").toLowerCase();

        return text.includes(query);
      });
    }

    const sort = $("#sortSelect")?.value || "newest";

    if (sort === "price-low") {
      results.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "price-high") {
      results.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sort === "oldest") {
      results.sort((a, b) => Number(a.date || 0) - Number(b.date || 0));
    } else {
      results.sort((a, b) => Number(b.date || 0) - Number(a.date || 0));
    }

    if (!results.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div style="font-size:45px">🔎</div>
          <h3>لا توجد إعلانات</h3>
          <p>جرّب تغيير البحث أو القسم.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = results.map(ad => {
      const image = ad.image
        ? `<img src="${escapeHTML(ad.image)}" alt="${escapeHTML(ad.title)}">`
        : `<div class="placeholder-image">📦</div>`;

      const isFavorite = favorites.includes(ad.id);

      return `
        <article class="ad-card">
          <div class="ad-image">
            ${image}
            <button
              class="favorite-btn ${isFavorite ? "active" : ""}"
              data-favorite="${escapeHTML(ad.id)}"
              aria-label="إضافة للمفضلة"
              type="button"
            >${isFavorite ? "♥" : "♡"}</button>
            <span class="condition-badge">
              ${escapeHTML(ad.condition)}
            </span>
          </div>

          <div class="ad-details">
            <h3>${escapeHTML(ad.title)}</h3>
            <div class="ad-price">${formatPrice(ad.price)}</div>
            <p class="ad-location">
              📍 ${escapeHTML(ad.governorate)}
              ${ad.area ? " - " + escapeHTML(ad.area) : ""}
            </p>
            <p class="ad-category">
              ${escapeHTML(getCategoryName(ad.category))}
            </p>
            <p class="ad-description">
              ${escapeHTML(ad.description)}
            </p>
          </div>
        </article>
      `;
    }).join("");
  }

  function openModal() {
    const modal = $("#adModal");
    if (modal) modal.classList.add("show");
  }

  function closeModal() {
    const modal = $("#adModal");
    if (modal) modal.classList.remove("show");
  }

  function previewImages() {
    const input = $("#adImages");
    const preview = $("#imagePreview");

    if (!input || !preview) return;

    const files = Array.from(input.files || []).slice(0, 2);

    selectedImages = [];
    preview.innerHTML = "";

    if (!files.length) return;

    files.forEach(file => {
      if (!file.type.startsWith("image/")) {
        showToast("اختر ملفات صور فقط.");
        return;
      }

      if (file.size > 3 * 1024 * 1024) {
        showToast("حجم الصورة يجب ألا يتجاوز 3 ميجابايت.");
        return;
      }

      const reader = new FileReader();

      reader.onload = () => {
        const imageData = reader.result;
        const image = new Image();

        image.onload = () => {
          const canvas = document.createElement("canvas");
          const maxWidth = 900;
          const scale = Math.min(1, maxWidth / image.width);

          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);

          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);

          const compressed = canvas.toDataURL("image/jpeg", 0.7);
          selectedImages.push(compressed);

          const img = document.createElement("img");
          img.src = compressed;
          img.alt = "معاينة الصورة";
          img.style.width = "85px";
          img.style.height = "85px";
          img.style.objectFit = "cover";
          img.style.borderRadius = "10px";
          img.style.margin = "5px";

          preview.appendChild(img);
        };

        image.onerror = () => showToast("تعذر قراءة إحدى الصور.");
        image.src = imageData;
      };

      reader.onerror = () => showToast("تعذر تحميل الصورة.");
      reader.readAsDataURL(file);
    });
  }

  function addNewAd(event) {
    event.preventDefault();

    const title = $("#adTitle")?.value.trim();
    const category = $("#adCategory")?.value;
    const condition = $("#adCondition")?.value;
    const price = Number($("#adPrice")?.value);
    const governorate = $("#adGovernorate")?.value;
    const area = $("#adArea")?.value.trim();
    const description = $("#adDescription")?.value.trim();

    if (!title || !category || !condition || !governorate) {
      showToast("من فضلك أكمل البيانات المطلوبة.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      showToast("اكتب سعرًا صحيحًا أكبر من صفر.");
      return;
    }

    const newAd = {
      id: "ad-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      title,
      category,
      condition,
      price,
      governorate,
      area,
      description,
      image: selectedImages[0] || "",
      date: Date.now()
    };

    const updatedAds = [newAd, ...ads];

    if (!saveData(STORAGE_ADS, updatedAds)) return;

    ads = updatedAds;

    const form = $("#adForm");
    if (form) form.reset();

    selectedImages = [];

    const preview = $("#imagePreview");
    if (preview) preview.innerHTML = "";

    closeModal();
    currentCategory = "all";
    currentFilter = "all";
    searchText = "";

    if ($("#searchInput")) $("#searchInput").value = "";

    $$(".category-btn").forEach(button => {
      button.classList.remove("active");
    });

    renderAds();
    showToast("تم نشر إعلانك على هذا الجهاز بنجاح.");
  }

  function toggleFavorite(id) {
    if (favorites.includes(id)) {
      favorites = favorites.filter(item => item !== id);
      showToast("تم حذف الإعلان من المفضلة.");
    } else {
      favorites.push(id);
      showToast("تمت إضافة الإعلان إلى المفضلة.");
    }

    saveData(STORAGE_FAVORITES, favorites);
    renderAds();
  }

  function setupEvents() {
    $("#sellBtn")?.addEventListener("click", openModal);
    $("#addNav")?.addEventListener("click", openModal);

    $("#closeModal")?.addEventListener("click", closeModal);

    $("#adModal")?.addEventListener("click", event => {
      if (event.target.id === "adModal") closeModal();
    });

    $("#adForm")?.addEventListener("submit", addNewAd);

    $("#adImages")?.addEventListener("change", previewImages);

    $("#searchInput")?.addEventListener("input", event => {
      searchText = event.target.value.trim();
      renderAds();
    });

    $("#searchBtn")?.addEventListener("click", () => {
      $("#searchInput")?.focus();
      searchText = $("#searchInput")?.value.trim() || "";
      renderAds();
    });

    $("#sortSelect")?.addEventListener("change", renderAds);

    $$(".category-btn").forEach(button => {
      button.addEventListener("click", () => {
        currentCategory = button.dataset.category || "all";

        $$(".category-btn").forEach(item => {
          item.classList.remove("active");
        });

        button.classList.add("active");
        renderAds();
      });
    });

    $$("[data-filter]").forEach(button => {
      button.addEventListener("click", () => {
        const value = button.dataset.filter;

        currentFilter = value === "جديد" ? "new"
          : value === "مستعمل" ? "used"
          : "all";

        $$("[data-filter]").forEach(item => {
          item.classList.remove("active");
        });

        button.classList.add("active");
        renderAds();
      });
    });

    $("#favoritesNav")?.addEventListener("click", () => {
      currentFilter = "favorites";
      currentCategory = "all";

      $$(".category-btn").forEach(item => item.classList.remove("active"));
      $$("[data-filter]").forEach(item => item.classList.remove("active"));

      renderAds();
      showToast("الإعلانات المفضلة");
    });

    $("#homeNav")?.addEventListener("click", () => {
      currentFilter = "all";
      currentCategory = "all";
      searchText = "";

      if ($("#searchInput")) $("#searchInput").value = "";

      $$(".category-btn").forEach(item => item.classList.remove("active"));
      $$("[data-filter]").forEach(item => item.classList.remove("active"));

      $('[data-filter="all"]')?.classList.add("active");
      renderAds();
    });

    $("#accountNav")?.addEventListener("click", () => {
      showToast("سيتم تفعيل الحسابات عند ربط قاعدة البيانات.");
    });

    $("#locationBtn")?.addEventListener("click", () => {
      const select = $("#adGovernorate");

      if (select) {
        select.focus();
        showToast("اختر محافظتك عند إضافة الإعلان.");
      } else {
        showToast("التصفح متاح في جميع محافظات مصر.");
      }
    });

    $("#adsContainer")?.addEventListener("click", event => {
      const button = event.target.closest("[data-favorite]");
      if (!button) return;

      toggleFavorite(button.dataset.favorite);
    });

    $("#languageBtn")?.addEventListener("click", () => {
      showToast("سنضيف اللغة الإنجليزية في الخطوة القادمة.");
    });
  }

  function initialize() {
    setupEvents();
    renderAds();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }

  // تسجيل خدمة التشغيل دون إنترنت
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js")
        .then(() => console.log("تم تجهيز التشغيل دون إنترنت"))
        .catch(error => console.error("خطأ Service Worker:", error));
    });
  }

})();
