
/* =====================================
   جديد ومستعمل - البيانات الأساسية
===================================== */

window.APP_DATA = {

  // أقسام التطبيق
  categories: [
    { id: "cars", ar: "سيارات", en: "Cars", icon: "🚗" },
    { id: "real-estate", ar: "عقارات", en: "Real Estate", icon: "🏠" },
    { id: "phones", ar: "موبايلات", en: "Phones", icon: "📱" },
    { id: "electronics", ar: "إلكترونيات", en: "Electronics", icon: "💻" },
    { id: "furniture", ar: "أثاث", en: "Furniture", icon: "🛋️" },
    { id: "appliances", ar: "أجهزة منزلية", en: "Home Appliances", icon: "🧺" },
    { id: "clothes", ar: "ملابس", en: "Clothes", icon: "👕" },
    { id: "other", ar: "أخرى", en: "Other", icon: "📦" }
  ],

  // محافظات مصر
  governorates: [
    "القاهرة",
    "الجيزة",
    "الإسكندرية",
    "الدقهلية",
    "البحر الأحمر",
    "البحيرة",
    "الفيوم",
    "الغربية",
    "الإسماعيلية",
    "المنوفية",
    "المنيا",
    "القليوبية",
    "الوادي الجديد",
    "السويس",
    "أسوان",
    "أسيوط",
    "بني سويف",
    "بورسعيد",
    "دمياط",
    "جنوب سيناء",
    "كفر الشيخ",
    "مطروح",
    "الأقصر",
    "قنا",
    "شمال سيناء",
    "سوهاج",
    "الشرقية"
  ],

  // إعلانات تجريبية للعرض فقط
  sampleAds: [
    {
      id: "sample-1",
      title: "سيارة هيونداي إلنترا",
      category: "cars",
      condition: "مستعمل",
      price: 450000,
      governorate: "القاهرة",
      area: "مدينة نصر",
      description: "سيارة بحالة جيدة، والمعاينة متاحة.",
      image: "",
      date: Date.now() - 100000
    },
    {
      id: "sample-2",
      title: "شقة للبيع",
      category: "real-estate",
      condition: "جديد",
      price: 1200000,
      governorate: "الجيزة",
      area: "حدائق الأهرام",
      description: "شقة للبيع بموقع مميز.",
      image: "",
      date: Date.now() - 200000
    },
    {
      id: "sample-3",
      title: "هاتف سامسونج",
      category: "phones",
      condition: "مستعمل",
      price: 8500,
      governorate: "الشرقية",
      area: "الزقازيق",
      description: "هاتف بحالة جيدة ويعمل بكفاءة.",
      image: "",
      date: Date.now() - 300000
    }
  ]

};
