
/* =========================================
   جديد ومستعمل - التطبيق الرئيسي
   Supabase Database + Authentication + Storage
========================================= */

(() => {
  "use strict";

  const STORAGE_FAVORITES = "gedid_mosta3mal_favorites";

  const db = window.supabaseClient;

  const data = window.APP_DATA || {
    categories: [],
    governorates: [],
    sampleAds: []
  };

  let ads = [];
  let favorites = loadFavorites();

  let currentCategory = "all";
  let currentFilter = "all";
  let searchText = "";
  let selectedImages = [];
  let currentUser = null;

  const $ = selector => document.querySelector(selector);
  const $$ = selector => document.querySelectorAll(selector);

  /* =========================================
     أدوات مساعدة
  ========================================= */

  function loadFavorites() {
    try {
      const saved = localStorage.getItem(STORAGE_FAVORITES);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  function saveFavorites() {
    localStorage.setItem(
      STORAGE_FAVORITES,
      JSON.stringify(favorites)
    );
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function formatPrice(price) {
    return Number(price || 0).toLocaleString("ar-EG") + " جنيه";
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
    }, 3000);
  }

  function getAdDate(ad) {
    return new Date(ad.created_at || ad.date || 0).getTime() || 0;
  }

  /* =========================================
     التحقق من الاتصال والحساب
  ========================================= */

  function checkConnection() {
    if (!db) {
      showToast("تعذر الاتصال بإعدادات Supabase. راجع ملف supabase-config.js");
      return false;
    }

    return true;
  }

  async function refreshUser() {
    if (!checkConnection()) return null;

    const { data: result, error } = await db.auth.getUser();

    if (error) {
      console.error(error);
      currentUser = null;
    } else {
      currentUser = result.user;
    }

    return currentUser;
  }

  /* =========================================
     تحميل الإعلانات من قاعدة البيانات
  ========================================= */

  async function loadAds() {
    const container = $("#adsContainer");

    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <span>⏳</span>
          <p>جاري تحميل الإعلانات...</p>
        </div>
      `;
    }

    if (!checkConnection()) return;

    const { data: result, error } = await db
      .from("ads")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("خطأ تحميل الإعلانات:", error);

      if (container) {
        container.innerHTML = `
          <div class="empty-state">
            <span>⚠️</span>
            <p>تعذر تحميل الإعلانات</p>
            <small>تحقق من الاتصال بالإنترنت ثم حاول مجددًا.</small>
          </div>
        `;
      }

      return;
    }

    ads = (result || []).map(ad => ({
      ...ad,
      image: ad.image_url || "",
      date: getAdDate(ad)
    }));

    renderAds();
  }

  /* =========================================
     عرض الإعلانات
  ========================================= */

  function renderAds() {
    const container = $("#adsContainer");
    if (!container) return;

    let results = [...ads];

    if (currentCategory !== "all") {
      results = results.filter(
        ad => ad.category === currentCategory
      );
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
    } else {
      results.sort((a, b) => getAdDate(b) - getAdDate(a));
    }

    if (!results.length) {
      container.innerHTML = `
        <div class="empty-state">
          <span>🔎</span>
          <p>لا توجد إعلانات</p>
          <small>كن أول من ينشر إعلانًا أو جرّب تغيير البحث.</small>
        </div>
      `;
      return;
    }

    container.innerHTML = results.map(ad => {
      const image = ad.image
        ? `<img src="${escapeHTML(ad.image)}"
             alt="${escapeHTML(ad.title)}"
             style="width:100%;height:100%;object-fit:cover">`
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

            <div class="ad-price">
              ${formatPrice(ad.price)}
            </div>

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

  /* =========================================
     تسجيل حساب جديد
  ========================================= */

  async function signUp() {
    if (!checkConnection()) return;

    const email = prompt("اكتب بريدك الإلكتروني:");
    if (!email) return;

    const password = prompt("أنشئ كلمة مرور لا تقل عن 6 أحرف:");
    if (!password) return;

    if (password.length < 6) {
      showToast("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
      return;
    }

    showToast("جاري إنشاء الحساب...");

    const { data: result, error } = await db.auth.signUp({
      email: email.trim(),
      password
    });

    if (error) {
  alert(
    "خطأ إنشاء الحساب:\n" +
    error.message +
    "\n\nرمز الخطأ: " +
    (error.code || "غير محدد")
  );

  console.error("Supabase SignUp Error:", error);
  return;
}

    if (result.session) {
      currentUser = result.user;
      showToast("تم إنشاء الحساب وتسجيل الدخول بنجاح.");
    } else {
      showToast("تم إنشاء الحساب. افحص بريدك لتأكيد التسجيل.");
    }
  }

  /* =========================================
     تسجيل الدخول
  ========================================= */

  async function signIn() {
    if (!checkConnection()) return;

    const email = prompt("اكتب بريدك الإلكتروني:");
    if (!email) return;

    const password = prompt("اكتب كلمة المرور:");
    if (!password) return;

    showToast("جاري تسجيل الدخول...");

    const { data: result, error } = await db.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error) {
      console.error(error);
      showToast("بيانات الدخول غير صحيحة أو الحساب غير مؤكد.");
      return;
    }

    currentUser = result.user;
    showToast("تم تسجيل الدخول بنجاح.");
    await loadAds();
  }

  /* =========================================
     تسجيل الخروج
  ========================================= */

  async function signOut() {
    if (!checkConnection()) return;

    const confirmed = confirm("هل تريد تسجيل الخروج؟");
    if (!confirmed) return;

    const { error } = await db.auth.signOut();

    if (error) {
      showToast("تعذر تسجيل الخروج.");
      return;
    }

    currentUser = null;
    showToast("تم تسجيل الخروج.");
  }

  /* =========================================
     واجهة الحساب
  ========================================= */

  async function accountMenu() {
    await refreshUser();

    if (currentUser) {
      const choice = confirm(
        "أنت مسجل الدخول بالفعل.\n" +
        "اضغط موافق لتسجيل الخروج، أو إلغاء للعودة."
      );

      if (choice) {
        await signOut();
      }

      return;
    }

    const choice = confirm(
      "مرحبًا بك في جديد ومستعمل!\n\n" +
      "موافق: تسجيل الدخول\n" +
      "إلغاء: إنشاء حساب جديد"
    );

    if (choice) {
      await signIn();
    } else {
      await signUp();
    }
  }

  /* =========================================
     نافذة إضافة الإعلان
  ========================================= */

  function openModal() {
    const modal = $("#adModal");
    if (modal) modal.classList.add("show");
  }

  function closeModal() {
    const modal = $("#adModal");
    if (modal) modal.classList.remove("show");
  }

  /* =========================================
     معاينة الصور وضغطها
  ========================================= */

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
        const image = new Image();

        image.onload = () => {
          const canvas = document.createElement("canvas");
          const maxWidth = 900;
          const scale = Math.min(1, maxWidth / image.width);

          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);

          const context = canvas.getContext("2d");

          context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
          );

          const compressed = canvas.toDataURL("image/jpeg", 0.7);

          selectedImages.push(compressed);

          const img = document.createElement("img");
          img.src = compressed;
          img.alt = "معاينة الصورة";

          preview.appendChild(img);
        };

        image.onerror = () => showToast("تعذر قراءة إحدى الصور.");
        image.src = reader.result;
      };

      reader.onerror = () => showToast("تعذر تحميل الصورة.");
      reader.readAsDataURL(file);
    });
  }

  /* =========================================
     رفع الصورة إلى Supabase Storage
  ========================================= */

  async function uploadImage(dataURL, userId) {
    if (!dataURL) return null;

    const response = await fetch(dataURL);
    const blob = await response.blob();

    const fileName =
      userId + "/" +
      Date.now() + "-" +
      Math.random().toString(36).slice(2, 9) +
      ".jpg";

    const { error } = await db.storage
      .from("ad-images")
      .upload(fileName, blob, {
        contentType: "image/jpeg",
        upsert: false
      });

    if (error) {
      console.error("خطأ رفع الصورة:", error);
      throw error;
    }

    const { data: urlData } = db.storage
      .from("ad-images")
      .getPublicUrl(fileName);

    return urlData.publicUrl;
  }

  /* =========================================
     نشر إعلان جديد
  ========================================= */

  async function addNewAd(event) {
    event.preventDefault();

    if (!checkConnection()) return;

    const user = await refreshUser();

    if (!user) {
      showToast("يجب تسجيل الدخول أولًا لنشر إعلان.");

      const login = confirm(
        "ليس لديك حساب مسجل الدخول.\n" +
        "هل تريد تسجيل الدخول الآن؟\n\n" +
        "موافق: تسجيل الدخول\n" +
        "إلغاء: إنشاء حساب"
      );

      if (login) {
        await signIn();
      } else {
        await signUp();
      }

      return;
    }

    const title = $("#adTitle")?.value.trim();
    const category = $("#adCategory")?.value;
    const condition = $("#adCondition")?.value;
    const price = Number($("#adPrice")?.value);
    const governorate = $("#adGovernorate")?.value;
    const area = $("#adArea")?.value.trim();
    const description = $("#adDescription")?.value.trim();

    if (!title || !category || !condition || !governorate || !area || !description) {
      showToast("من فضلك أكمل جميع البيانات المطلوبة.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      showToast("اكتب سعرًا صحيحًا أكبر من صفر.");
      return;
    }

    const submitButton = $("#adForm button[type='submit']");

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "جاري نشر الإعلان...";
    }

    try {
      let imageURL = null;

      if (selectedImages.length > 0) {
        imageURL = await uploadImage(selectedImages[0], user.id);
      }

      const newAd = {
        title,
        category,
        condition,
        price,
        governorate,
        area,
        description,
        image_url: imageURL,
        user_id: user.id
      };

      const { data: inserted, error } = await db
        .from("ads")
        .insert(newAd)
        .select()
        .single();

      if (error) throw error;

      ads.unshift({
        ...inserted,
        image: inserted.image_url || "",
        date: getAdDate(inserted)
      });

      const form = $("#adForm");
      if (form) form.reset();

      selectedImages = [];

      const preview = $("#imagePreview");
      if (preview) preview.innerHTML = "";

      closeModal();

      currentCategory = "all";
      currentFilter = "all";
      searchText = "";

      if ($("#searchInput")) {
        $("#searchInput").value = "";
      }

      $$(".category-btn").forEach(button => {
        button.classList.remove("active");
      });

      $$("[data-filter]").forEach(button => {
        button.classList.remove("active");
      });

      $('[data-filter="all"]')?.classList.add("active");

      renderAds();
      showToast("تم نشر إعلانك بنجاح للجميع.");

    } catch (error) {
      console.error("خطأ نشر الإعلان:", error);

      showToast(
        "تعذر نشر الإعلان: " +
        (error.message || "حدث خطأ غير معروف.")
      );

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "نشر الإعلان";
      }
    }
  }

  /* =========================================
     المفضلة
  ========================================= */

  function toggleFavorite(id) {
    if (favorites.includes(id)) {
      favorites = favorites.filter(item => item !== id);
      showToast("تم حذف الإعلان من المفضلة.");
    } else {
      favorites.push(id);
      showToast("تمت إضافة الإعلان إلى المفضلة.");
    }

    saveFavorites();
    renderAds();
  }

  /* =========================================
     الأحداث
  ========================================= */

  function setupEvents() {
    $("#sellBtn")?.addEventListener("click", openModal);
    $("#addNav")?.addEventListener("click", openModal);

    $("#closeModal")?.addEventListener("click", closeModal);

    $("#adModal")?.addEventListener("click", event => {
      if (event.target.id === "adModal") {
        closeModal();
      }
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

        currentFilter =
          value === "جديد" ? "new" :
          value === "مستعمل" ? "used" :
          "all";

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

      $$(".category-btn").forEach(item => {
        item.classList.remove("active");
      });

      $$("[data-filter]").forEach(item => {
        item.classList.remove("active");
      });

      renderAds();
      showToast("الإعلانات المفضلة");
    });

    $("#homeNav")?.addEventListener("click", () => {
      currentFilter = "all";
      currentCategory = "all";
      searchText = "";

      if ($("#searchInput")) {
        $("#searchInput").value = "";
      }

      $$(".category-btn").forEach(item => {
        item.classList.remove("active");
      });

      $$("[data-filter]").forEach(item => {
        item.classList.remove("active");
      });

      $('[data-filter="all"]')?.classList.add("active");

      renderAds();
    });

    $("#accountNav")?.addEventListener("click", accountMenu);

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
      showToast("سنضيف اللغة الإنجليزية في تحديث قادم.");
    });
  }

  /* =========================================
     بدء التطبيق
  ========================================= */

  async function initialize() {
    setupEvents();

    if (!checkConnection()) return;

    await refreshUser();
    await loadAds();

    db.auth.onAuthStateChange((_event, session) => {
      currentUser = session?.user || null;
    });

    console.log("تم تشغيل تطبيق جديد ومستعمل.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }

  /* =========================================
     خدمة التشغيل دون إنترنت
  ========================================= */

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js")
        .then(() => console.log("تم تجهيز التشغيل دون إنترنت"))
        .catch(error => console.error("Service Worker:", error));
    });
  }

})();
