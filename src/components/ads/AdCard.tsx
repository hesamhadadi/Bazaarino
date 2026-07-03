'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Clock, Eye, Sparkles, BadgeCheck } from 'lucide-react';
import { getCategoryById, getCityLabel } from '@/lib/constants';
import FavoriteButton from '@/components/ads/FavoriteButton';
import CategoryIcon from '@/components/ui/CategoryIcon';
import { formatFaNumber, toFaDigits } from '@/lib/locale';
import MarketPriceBadge from '@/components/ads/MarketPriceBadge';
import { getAdPath } from '@/lib/ad-url';

interface AdCardProps {
  ad: {
    _id: string;
    title: string;
    price?: number;
    priceType: string;
    city: string;
    category: string;
    images: string[];
    isFeatured: boolean;
    featuredUntil?: string;
    isUrgent?: boolean;
    bumpedAt?: string;
    bumpCount?: number;
    marketPrice?: {
      referencePrice: number;
      sampleSize: number;
    } | null;
    housing?: {
      residenceEligible?: boolean;
      preferredGender?: 'male' | 'female' | 'any';
      availabilityStartDate?: string;
      billsInfo?: 'included' | 'not-included' | 'partial';
      agencyFee?: number;
      isAllInclusivePrice?: boolean;
    };
    listingMode?: 'offer' | 'request';
    userId?: {
      name?: string;
      avatar?: string;
      role?: string;
    } | string;
    views: number;
    createdAt: string;
  };
}

function formatPrice(price?: number, priceType?: string): string {
  if (priceType === 'free') return 'رایگان';
  if (priceType === 'negotiable') return 'توافقی';
  if (priceType === 'exchange') return 'معاوضه';
  if (!price) return 'توافقی';
  return `€${formatFaNumber(price)}`;
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'همین الان';
  if (diff < 3600) return `${toFaDigits(Math.floor(diff / 60))} دقیقه پیش`;
  if (diff < 86400) return `${toFaDigits(Math.floor(diff / 3600))} ساعت پیش`;
  if (diff < 2592000) return `${toFaDigits(Math.floor(diff / 86400))} روز پیش`;
  return `${toFaDigits(Math.floor(diff / 2592000))} ماه پیش`;
}

export default function AdCard({ ad }: AdCardProps) {
  const isFeaturedActive = ad.isFeatured && (!ad.featuredUntil || new Date(ad.featuredUntil) >= new Date());
  const adUser = typeof ad.userId === 'object' ? ad.userId : null;
  const isAdminPoster = adUser?.role === 'admin';
  const category = getCategoryById(ad.category);

  return (
    <Link href={getAdPath(ad)}>
      <div className={`h-full flex flex-col bg-white rounded-2xl overflow-hidden border cursor-pointer hover:-translate-y-0.5 hover:shadow-lg transition-all ${
        isFeaturedActive ? 'border-orange-300 shadow-orange-100 shadow-md' : 'border-gray-100'
      }`}>
        <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
          {ad.images?.[0] ? (
            <Image src={ad.images[0]} alt={ad.title} fill className="object-cover" sizes="(max-width: 640px) 50vw, 25vw" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <CategoryIcon categoryId={ad.category} size={34} />
            </div>
          )}
          {isFeaturedActive && (
            <div className="absolute top-2 right-2 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg shadow-orange-300/40">
              <Sparkles size={10} />
              ویژه پلاس
            </div>
          )}
          <FavoriteButton adId={ad._id} className="absolute top-2 left-2 w-7 h-7 shadow-sm" />
          {ad.category === 'real-estate' && ad.housing?.residenceEligible && (
            <div className="absolute top-11 left-2 bg-emerald-600/95 text-white text-[10px] px-2 py-1 rounded-full">
              رزیدنسا
            </div>
          )}
          {ad.listingMode === 'request' && (
            <div className="absolute top-2 right-2 bg-indigo-600/95 text-white text-[10px] px-2 py-1 rounded-full">
              متقاضی
            </div>
          )}
          {ad.isUrgent && (
            <div className="absolute top-2 left-11 bg-red-600/95 text-white text-[10px] px-2 py-1 rounded-full">
              فوری
            </div>
          )}
          {(ad.bumpCount || 0) > 0 && (
            <div className="absolute top-11 right-2 bg-blue-600/95 text-white text-[10px] px-2 py-1 rounded-full">
              نردبان‌شده
            </div>
          )}
          {/* View counts are intentionally hidden from public ad cards.
              They remain visible only inside the /admin panel — see the
              isAdmin guard in src/app/ads/[id]/page.tsx for the rationale. */}
        </div>
        <div className="p-3 flex-1 flex flex-col">
          <h3 className="font-semibold text-gray-800 text-sm line-clamp-2 mb-2 leading-relaxed">{ad.title}</h3>
          <div className="text-orange-600 font-bold text-sm mb-2">{formatPrice(ad.price, ad.priceType)}</div>
          {ad.category === 'real-estate' && (
            <div className="mb-2">
              <MarketPriceBadge price={ad.price} marketPrice={ad.marketPrice || undefined} compact />
            </div>
          )}
          {ad.category === 'real-estate' && (
            <div className="flex flex-wrap gap-1 mb-2">
              {ad.housing?.preferredGender === 'female' && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-50 text-pink-700">فقط خانم</span>
              )}
              {ad.housing?.preferredGender === 'male' && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">فقط آقا</span>
              )}
              {ad.housing?.isAllInclusivePrice && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">all-inclusive</span>
              )}
              {ad.housing?.agencyFee !== undefined && ad.housing?.agencyFee !== null && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">agency €{formatFaNumber(ad.housing.agencyFee)}</span>
              )}
            </div>
          )}
          <div className="flex flex-col gap-1 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full overflow-hidden bg-gray-100 flex-shrink-0">
                <Image src={adUser?.avatar || '/default-avatar.svg'} alt={adUser?.name || 'user'} width={24} height={24} className="w-full h-full object-cover" />
              </div>
              <span className="text-[11px] text-gray-500 truncate inline-flex items-center gap-1 max-w-[120px] sm:max-w-[160px]">
                {adUser?.name || 'کاربر بازارینو'}
                {isAdminPoster && <BadgeCheck size={12} className="text-sky-500 fill-sky-500/20" />}
              </span>
            </div>
            <div className="text-[11px] text-gray-400 inline-flex items-center gap-1">
              <Clock size={10} />
              {timeAgo(ad.createdAt)}
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-gray-400 mt-auto">
            <div className="flex items-center gap-1 min-w-0">
              <MapPin size={10} />
              <span className="truncate max-w-[86px] sm:max-w-none">{getCityLabel(ad.city)}</span>
            </div>
            <span className="inline-flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px]">
              <CategoryIcon categoryId={ad.category} size={11} />
              {category?.label || 'متفرقه'}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
