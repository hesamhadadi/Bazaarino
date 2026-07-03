import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import connectDB from '@/lib/mongodb';
import Article from '@/models/Article';
import User from '@/models/User';
import { slugify } from '@/lib/slug';
import { AUTO_ARTICLE_TOPICS } from '@/lib/auto-article-topics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MODEL = 'gemini-2.0-flash-exp';

type GeneratedArticle = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags: string[];
};

function isAuthorized(request: NextRequest) {
  const auth = request.headers.get('authorization') || '';
  const expected = `Bearer ${process.env.CRON_SECRET || ''}`;
  return request.headers.get('x-vercel-cron') === '1' || (process.env.CRON_SECRET && auth === expected);
}

function nextPublishDate() {
  const dt = new Date();
  dt.setUTCDate(dt.getUTCDate() + 1);
  dt.setUTCHours(7, 0, 0, 0);
  return dt;
}

async function pickTopic() {
  const existing = await Article.find({})
    .select('slug previousSlugs createdAt')
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  const used = new Set<string>();
  for (const item of existing as any[]) {
    if (item.slug) used.add(item.slug);
    for (const prev of item.previousSlugs || []) used.add(prev);
  }
  return AUTO_ARTICLE_TOPICS.find((topic) => !used.has(topic.slugSeed)) || null;
}

async function resolveAuthorId() {
  const email = process.env.AUTO_ARTICLE_AUTHOR_EMAIL;
  const query = email ? { email } : { role: 'admin' };
  const author = await User.findOne(query).select('_id email role').lean<{ _id: unknown } | null>();
  return author?._id;
}

function parseModelJson(text: string): GeneratedArticle {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function handler(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ message: 'unauthorized' }, { status: 401 });
  }
  if (process.env.AUTO_ARTICLES_ENABLED !== 'true') {
    return NextResponse.json({ ok: true, skipped: 'AUTO_ARTICLES_ENABLED is not true' });
  }
  if (!process.env.GOOGLE_GEMINI_API_KEY) {
    return NextResponse.json({ message: 'GOOGLE_GEMINI_API_KEY is not configured' }, { status: 500 });
  }

  await connectDB();

  const queuedCount = await Article.countDocuments({ status: 'scheduled' });
  const minQueued = Number(process.env.AUTO_ARTICLES_MIN_QUEUE || 3);
  if (queuedCount >= minQueued) {
    return NextResponse.json({ ok: true, skipped: 'queue-is-full', queuedCount, minQueued });
  }

  const topic = await pickTopic();
  if (!topic) {
    return NextResponse.json({ ok: true, skipped: 'no-unused-topic' });
  }

  const authorId = await resolveAuthorId();
  if (!authorId) {
    return NextResponse.json({ message: 'No admin author found for auto articles' }, { status: 500 });
  }

  const prompt = `تو سردبیر فارسی بازارینو هستی؛ بازارینو مارکت‌پلیس ایرانیان اروپا است.

یک مقاله SEO فارسی و قابل انتشار برای موضوع زیر بساز:
- عنوان موضوع: ${topic.title}
- نیت جستجو: ${topic.intent}
- تگ‌ها: ${topic.tags.join(', ')}
- لینک‌های داخلی مجاز: ${topic.internalLinks.join(', ')}

قواعد کیفیت:
1. متن باید فارسی روان، دقیق، غیرتبلیغاتی و کاربردی باشد.
2. طول محتوا ۱۲۰۰ تا ۱۸۰۰ کلمه باشد.
3. از ساختار Markdown با H2/H3، جدول، چک‌لیست و بخش «اشتباه‌های رایج» استفاده کن.
4. حداقل ۳ لینک داخلی از فهرست بالا را طبیعی داخل متن بگذار.
5. ادعای قانونی/مالی حساس را قطعی ننویس؛ بگو قبل از اقدام از مرجع رسمی یا متخصص بپرسند.
6. slug باید لاتین، کوتاه، lowercase و نزدیک به این مقدار باشد: ${topic.slugSeed}
7. فقط JSON خام بده، بدون markdown fence:
{
  "title": "...",
  "slug": "...",
  "excerpt": "...",
  "content": "...",
  "tags": ["...", "..."]
}`;

  try {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: MODEL,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.55,
      },
    });
    const result = await model.generateContent(prompt);
    const generated = parseModelJson(result.response.text());
    const baseSlug = slugify(topic.slugSeed) || topic.slugSeed;
    let slug = baseSlug;
    let counter = 1;
    while (await Article.exists({ slug })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const scheduledFor = nextPublishDate();
    const article = await Article.create({
      title: String(generated.title || topic.title).slice(0, 140),
      slug,
      excerpt: String(generated.excerpt || topic.intent).slice(0, 320),
      content: String(generated.content || '').trim(),
      tags: Array.isArray(generated.tags) && generated.tags.length ? generated.tags : topic.tags,
      status: 'scheduled',
      scheduledFor,
      publishedAt: undefined,
      authorId,
      isHot: false,
      previousSlugs: [],
    });

    return NextResponse.json({
      ok: true,
      mode: 'generated-and-scheduled',
      slug: article.slug,
      title: article.title,
      scheduledFor,
    });
  } catch (err) {
    console.error('[cron/generate-article]', err);
    return NextResponse.json({ message: 'auto article generation failed' }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
