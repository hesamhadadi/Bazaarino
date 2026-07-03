import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, Home as HomeIcon, Calendar, Plus, TrendingUp } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import BottomNav from '@/components/layout/BottomNav';
import Footer from '@/components/layout/Footer';
import AdCard from '@/components/ads/AdCard';
import LatestAdsSection from '@/components/home/LatestAdsSection';
import HomeSearchPanel from '@/components/home/HomeSearchPanel';
import HomeArticlesSection from '@/components/home/HomeArticlesSection';
import CityLandingCards from '@/components/home/CityLandingCards';
import HomeBanner from '@/components/home/HomeBanner';
import RecentlyViewedStrip from '@/components/ads/RecentlyViewedStrip';
import CityIcon from '@/components/ui/CityIcon';
import { CATEGORIES, CITIES, COUNTRIES } from '@/lib/constants';
import { getCategoryImage } from '@/lib/category-images';
import { DEFAULT_VISUAL, getCityVisualsBulk } from '@/lib/city-images';
import connectDB from '@/lib/mongodb';
import Ad from '@/models/Ad';
import { attachMarketPriceToAds } from '@/lib/market-price';
import { toFaDigits } from '@/lib/locale';
import { getAppUrl } from '@/lib/app-url';
import { getAdPath } from '@/lib/ad-url';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

async function getLatestAds() {
  try {
    await connectDB();
    const now = new Date();
    const [ads, total] = await Promise.all([
      Ad.find({ status: 'approved' })
        .populate('userId', 'name avatar role')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
      Ad.countDocuments({ status: 'approved' }),
    ]);
    const normalized = ads.map((ad: any) => ({
      ...ad,
      isFeatured: ad.isFeatured && (!ad.featuredUntil || new Date(ad.featuredUntil) >= now),
    }));
    const withMarket = await attachMarketPriceToAds(normalized as any[]);
    return { ads: JSON.parse(JSON.stringify(withMarket)), hasMore: total > 12 };
  } catch (err) {
    console.error('[home/latest] failed', err);
    return { ads: [], hasMore: false };
  }
}

async function getHomeArticles() {
  try {
    const Article = (await import('@/models/Article')).default;
    await import('@/models/User');
    await connectDB();
    const items = await Article.find({ status: 'published' })
      .select('title slug excerpt coverImage tags isHot views createdAt publishedAt')
      .sort({ isHot: -1, publishedAt: -1, createdAt: -1 })
      .limit(5)
      .lean();
    return JSON.parse(JSON.stringify(items));
  } catch (err) {
    console.error('[home/articles] failed', err);
    return [];
  }
}

async function getFeaturedAds() {
  try {
    await connectDB();
    const now = new Date();
    const ads = await Ad.find({ status: 'approved', isFeatured: true })
      .or([{ featuredUntil: { $exists: false } }, { featuredUntil: { $gte: now } }])
      .populate('userId', 'name avatar role')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();
    return JSON.parse(JSON.stringify(ads));
  } catch (err) {
    console.error('[home/featured] failed', err);
    return [];
  }
}

const TRENDING_QUERIES = [
  { q: 'اجاره آپارتمان', city: 'rome' },
  { q: 'هم‌خانه', city: 'milan' },
  { q: 'لپ‌تاپ', city: '' },
  { q: 'خودرو', city: 'berlin' },
  { q: 'استخدام', city: '' },
  { q: 'رزیدنسا', city: '' },
];

export default async function HomePage() {
  const homeCitySlugs = CITIES.filter((city) => city.country !== 'other').map((city) => city.value);
  const [latestData, featuredAds, homeArticles, cityVisuals] = await Promise.all([
    getLatestAds(),
    getFeaturedAds(),
    getHomeArticles(),
    getCityVisualsBulk(homeCitySlugs),
  ]);
  const latestAds = latestData.ads;

  const cityGroups = COUNTRIES.map((country) => ({
    ...country,
    cities: CITIES.filter((city) => city.country === country.value),
  }));

  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: [...featuredAds, ...latestAds].slice(0, 10).map((ad: any, idx: number) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${getAppUrl()}${getAdPath(ad)}`,
      name: ad.title,
    })),
  };

  return (
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <Navbar />

      {/* HERO — search-first, no decoration */}
      <section className="border-b border-gray-100 bg-gradient-to-b from-orange-50/40 to-white">
        <div className="max-w-6xl mx-auto px-4 pt-10 pb-8 md:pt-16 md:pb-12">
          <div className="max-w-3xl">
            <h1 className="text-3xl md:text-5xl font-black text-gray-900 leading-tight tracking-tight">
              نیازمندی‌های ایرانیان اروپا
            </h1>
            <p className="mt-3 text-base md:text-lg text-gray-600">
              خرید، فروش، اجاره مسکن و رزرو خانه در ایتالیا، آلمان و انگلستان.
            </p>
          </div>

          {/* Big search bar */}
          <div className="mt-6">
            <HomeSearchPanel />
          </div>

          {/* Trending searches */}
          <div className="mt-5 flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs text-gray-500">
              <TrendingUp size={12} /> ترند:
            </span>
            {TRENDING_QUERIES.map((t) => (
              <Link
                key={t.q + t.city}
                href={`/search?q=${encodeURIComponent(t.q)}${t.city ? `&city=${t.city}` : ''}`}
                className="text-xs px-3 py-1.5 rounded-full border border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-700 transition"
              >
                {t.q}{t.city ? ` در ${CITIES.find((c) => c.value === t.city)?.label.split(' ')[0]}` : ''}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOME BANNER — large hero billboard, only renders if an active banner exists */}
      <HomeBanner slot="hero" />

      {/* RECENTLY VIEWED — only shown to returning users with localStorage history */}
      <section>
        <div className="max-w-6xl mx-auto px-4 pt-6">
          <RecentlyViewedStrip />
        </div>
      </section>

      {/* CATEGORY ROW — image cards */}
      <section className="border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-end justify-between mb-4">
            <div>
              <h2 className="text-xl md:text-2xl font-black text-gray-900">دسته‌بندی‌ها</h2>
              <p className="text-xs text-gray-500 mt-1">هر چیزی که دنبالشی، اینجاست.</p>
            </div>
            <Link href="/search" className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-0.5">
              همه دسته‌ها <ArrowLeft size={12} />
            </Link>
          </div>
          <div className="-mx-4 px-4 overflow-x-auto scroll-smooth no-scrollbar">
            <div className="flex md:grid md:grid-cols-4 lg:grid-cols-6 gap-3 min-w-max md:min-w-0">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/search?category=${cat.id}`}
                  className="group relative flex flex-col w-36 md:w-auto overflow-hidden rounded-2xl border border-gray-200 bg-white hover:shadow-lg transition"
                >
                  <div className="relative w-full aspect-[4/3] bg-gray-100 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getCategoryImage(cat.id)}
                      alt={cat.label}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    <div className="absolute bottom-2 right-3 left-3">
                      <p className="text-white text-sm font-bold drop-shadow-sm leading-tight">{cat.label}</p>
                      {cat.subcategories?.[0] && (
                        <p className="text-white/80 text-[10px] mt-0.5 truncate">
                          {cat.subcategories.slice(0, 2).map((s) => s.label).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CITY ROW */}
      <section className="border-b border-gray-100 bg-gray-50/50">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl md:text-2xl font-black text-gray-900">شهرهای محبوب</h2>
              <p className="text-xs text-gray-500 mt-1">مرتب‌شده بر اساس کشور برای جست‌وجوی سریع‌تر.</p>
            </div>
            <Link href="/search" className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-0.5">
              همه <ArrowLeft size={12} />
            </Link>
          </div>
          <div className="space-y-5">
            {cityGroups.map((group) => (
              <div key={group.value}>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-gray-500">{group.label}</p>
                  <Link href={`/search?country=${group.value}`} className="text-[11px] font-medium text-orange-600 hover:text-orange-700">
                    همه آگهی‌های {group.label}
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {group.cities.map((city) => {
                    const visual = cityVisuals[city.value] || DEFAULT_VISUAL;
                    const backgroundImage = visual.image
                      ? `linear-gradient(to top, rgba(15,23,42,0.66), rgba(15,23,42,0.18)), url(${visual.image}), linear-gradient(135deg, #f97316, #0f172a)`
                      : undefined;

                    return (
                      <Link
                        key={city.value}
                        href={`/search?country=${city.country}&city=${city.value}`}
                        className={`group relative min-h-[108px] overflow-hidden rounded-2xl border border-white/60 bg-gradient-to-br ${visual.gradient} p-3 text-white shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-lg`}
                        style={backgroundImage ? { backgroundImage, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
                      >
                        <span className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/10 opacity-0 transition group-hover:opacity-100" />
                        <span className="relative flex items-center justify-between gap-2">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white shadow-sm backdrop-blur-sm ring-1 ring-white/25">
                            <CityIcon city={city.value} size={16} />
                          </span>
                          <span className="text-2xl leading-none drop-shadow-sm">{visual.emoji}</span>
                        </span>
                        <span className="relative mt-4 block truncate text-sm font-black drop-shadow-sm">{city.label}</span>
                        <span className="relative mt-1 block text-[10px] font-medium text-white/80">{group.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CITY LANDING CARDS — published city hub pages, only renders if any exist */}
      <CityLandingCards />

      {/* FEATURED — only if any */}
      {featuredAds.length > 0 && (
        <section className="border-b border-gray-100">
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="flex items-end justify-between mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-orange-600 mb-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                  ویژه
                </div>
                <h2 className="text-xl md:text-2xl font-black text-gray-900">آگهی‌های ویژه</h2>
              </div>
              <Link href="/search?featured=1" className="text-xs text-gray-600 hover:text-gray-900 inline-flex items-center gap-0.5">
                همه <ArrowLeft size={12} />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {featuredAds.slice(0, 8).map((ad: any) => (
                <AdCard key={ad._id} ad={ad as any} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RESERVATION CTA — single card */}
      <section className="border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <Link
            href="/house-reservation"
            className="group block rounded-2xl border border-gray-200 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-6 md:p-8 hover:border-orange-300 hover:shadow-md transition"
          >
            <div className="flex items-start gap-4">
              <div className="hidden md:flex w-12 h-12 rounded-xl bg-white border border-orange-100 items-center justify-center text-orange-600">
                <Calendar size={22} />
              </div>
              <div className="flex-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-orange-600 mb-1.5">
                  <HomeIcon size={11} /> رزرو خانه
                </div>
                <h2 className="text-lg md:text-xl font-black text-gray-900 mb-1">
                  خانه روزانه و هفتگی برای ایرانیان اروپا
                </h2>
                <p className="text-sm text-gray-600 leading-6">
                  با تاریخ ورود و خروج جست‌وجو کن، مستقیم با میزبان ایرانی صحبت کن.
                </p>
              </div>
              <div className="self-center text-gray-400 group-hover:text-orange-600 transition">
                <ArrowLeft size={18} />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* MAGAZINE / ARTICLES — placed before the infinite-scroll ads list so it's
          reachable without paging through every recent ad */}
      <HomeArticlesSection articles={homeArticles} />

      {/* LATEST */}
      <section>
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-end justify-between mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1">
                به‌روز
              </div>
              <h2 className="text-xl md:text-2xl font-black text-gray-900">جدیدترین آگهی‌ها</h2>
              {latestAds.length > 0 && (
                <p className="text-xs text-gray-500 mt-1">
                  {toFaDigits(String(latestAds.length))} آگهی تازه از سراسر اروپا
                </p>
              )}
            </div>
            <Link
              href="/ads/new"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 text-xs font-semibold transition"
            >
              <Plus size={14} /> ثبت آگهی
            </Link>
          </div>

          {latestAds.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-12 text-center">
              <p className="text-gray-500 text-sm mb-3">هنوز آگهی‌ای ثبت نشده.</p>
              <Link
                href="/ads/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 text-sm font-semibold"
              >
                <Plus size={14} /> اولین آگهی رو ثبت کن
              </Link>
            </div>
          ) : (
            <LatestAdsSection initialAds={latestAds} initialHasMore={latestData.hasMore} />
          )}
        </div>
      </section>

      <Footer />
      <BottomNav />
    </div>
  );
}
