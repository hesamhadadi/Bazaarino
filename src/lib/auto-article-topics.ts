export type AutoArticleTopic = {
  slugSeed: string;
  title: string;
  intent: string;
  tags: string[];
  internalLinks: string[];
};

export const AUTO_ARTICLE_TOPICS: AutoArticleTopic[] = [
  {
    slugSeed: 'ejare-khaneh-roma-daneshjoo',
    title: 'اجاره خانه در رم برای دانشجوی ایرانی',
    intent: 'راهنمای عملی اجاره اتاق و آپارتمان دانشجویی در رم، محله‌ها، مدارک، بودجه و هشدارهای کلاهبرداری.',
    tags: ['اجاره خانه', 'رم', 'دانشجو', 'ایتالیا'],
    internalLinks: ['/search?category=real-estate&city=rome', '/house-reservation', '/news/ejare-khaneh-italia-2026'],
  },
  {
    slugSeed: 'hamkhaneh-milan-irani',
    title: 'پیدا کردن هم‌خانه ایرانی در میلان',
    intent: 'راهنمای امن پیدا کردن هم‌خانه، تقسیم هزینه‌ها، قرارداد، ودیعه و نکات زندگی مشترک در میلان.',
    tags: ['هم‌خانه', 'میلان', 'اجاره', 'ایتالیا'],
    internalLinks: ['/search?category=real-estate&city=milan', '/ads/new', '/news/ejare-khaneh-italia-kolahbardari'],
  },
  {
    slugSeed: 'khodro-dast-dovom-alman',
    title: 'خرید ماشین دست دوم در آلمان برای ایرانی‌ها',
    intent: 'چک‌لیست خرید خودرو کارکرده، بیمه، ثبت، هزینه‌های پنهان و راه‌های جلوگیری از ضرر.',
    tags: ['خودرو', 'آلمان', 'خرید ماشین', 'مهاجرت'],
    internalLinks: ['/search?category=vehicles&country=germany', '/ads/new'],
  },
  {
    slugSeed: 'kar-daneshjoo-italia',
    title: 'کار دانشجویی در ایتالیا برای ایرانی‌ها',
    intent: 'ساعت مجاز کار، قراردادهای رایج، شهرهای بهتر، حقوق تقریبی و مسیر پیدا کردن کار پاره‌وقت.',
    tags: ['کار دانشجویی', 'ایتالیا', 'استخدام', 'دانشجو'],
    internalLinks: ['/search?category=jobs&country=italy', '/news/permesso-soggiorno-italia-2026'],
  },
  {
    slugSeed: 'ersal-bar-iran-europe',
    title: 'ارسال بار از ایران به اروپا',
    intent: 'مقایسه روش‌های ارسال، هزینه‌ها، گمرک، مدارک و نکات بسته‌بندی برای مهاجران.',
    tags: ['ارسال بار', 'ایران', 'اروپا', 'مهاجرت'],
    internalLinks: ['/search?category=services', '/news/ersal-baste-italia-iran'],
  },
  {
    slugSeed: 'revolut-bank-italia',
    title: 'افتتاح حساب Revolut و بانک آنلاین در ایتالیا',
    intent: 'راهنمای انتخاب حساب آنلاین، مدارک، محدودیت‌ها، انتقال پول و اشتباه‌های رایج تازه‌واردها.',
    tags: ['بانک', 'Revolut', 'ایتالیا', 'انتقال پول'],
    internalLinks: ['/news/enteghal-pool-iran-europe', '/news/codice-fiscale-italia-2026'],
  },
];
