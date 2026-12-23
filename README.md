<p align="center">
  <img src="public/logo.png" alt="غرس" width="120" />
</p>

<p align="center"><a href="#ar">العربية</a> | <a href="#en">English</a></p>

<a id="ar"></a>

<div dir="rtl">

# غرس

**نحو مساحات أكثر اخضرارًا بالذكاء الاصطناعي**

![الصفحة الرئيسية لمنصة غرس](docs/screenshots/home.png)

## الفكرة

كثير من الناس في الرياض يرغبون في تشجير أسطح منازلهم وأفنيتها وشرفاتها وحدائق مدارسهم، لكنهم لا يعرفون من أين يبدؤون: أي نبات يناسب المساحة، وكم يحتاج من ماء وشمس، وهل ينمو بشكل صحيح.

غرس منصة عربية مجانية تجيب عن هذه الأسئلة من صورة واحدة: تحلّل المساحة بالذكاء الاصطناعي، وتقترح نباتات موثوقة تلائم المناخ الحار الجاف، وتتابع نموها بالصور عبر الزمن.

## الوظائف الثلاث

- **المحلّل البيئي:** يقيّم صورة المساحة وإجابات أربعة أسئلة، ويعطي تقييمًا (جيد، أو متوسط، أو يحتاج إلى تحسين) مع ملاحظات عملية.
- **المستشار الزراعي:** يقترح من 3 إلى 5 نباتات من «دليل النباتات بمنطقة الرياض» مع سبب كل اختيار، وتُحفظ في خطة الغرس.
- **راصد النمو:** يقارن أحدث صورتين ويقدّم تقريرًا وثلاث نصائح للعناية، ويذكّر بالمتابعة كل 14 يومًا.

## صور المنصة

| تحليل مساحة جديدة                                  | خطة الغرس                                           |
| -------------------------------------------------- | --------------------------------------------------- |
| ![تحليل مساحة جديدة](docs/screenshots/analyze.png) | ![خطة الغرس](docs/screenshots/plan.png)             |
| **المتابعة**                                       | **مشاريعي**                                         |
| ![المتابعة](docs/screenshots/growth.png)           | ![مشاريعي](docs/screenshots/projects.png)           |
| **عن غرس**                                         | **على الجوال**                                      |
| ![عن غرس](docs/screenshots/about.png)              | ![الرئيسية على الجوال](docs/screenshots/mobile.png) |

## التقنيات

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-Auth_·_Postgres_·_Storage-3FCF8E?logo=supabase&logoColor=white) ![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel)

## مصدر البيانات

كل النباتات المقترحة من «دليل النباتات بمنطقة الرياض» الصادر عن الهيئة العليا لتطوير مدينة الرياض (1435هـ)، ولكل نبات رقم صفحته في الدليل.

## التشغيل السريع

1. نزّل خطَّي ثمانية من [thmanyah.com](https://thmanyah.com) وضع ملفاتهما في `app/fonts/` ([لماذا؟](docs/TECHNICAL.md#الهوية-البصرية): ترخيص الخط يمنع إرفاقه بالمستودع).
2. `npm install`
3. انسخ `.env.example` إلى `.env.local` (أو اتركه فارغًا ليعمل الموقع في وضع العرض ببيانات تجريبية).
4. `npm run dev` ثم افتح http://localhost:3000

التفاصيل الكاملة (إعداد Supabase، ومسار البيانات، والاختبارات، والنشر) في [docs/TECHNICAL.md](docs/TECHNICAL.md).

## الأمان

- مفتاح Gemini يُقرأ على الخادم فقط، ولا يصل أي مفتاح سري إلى المتصفح.
- سياسات RLS مفعّلة على كل الجداول، فلا يرى كل مستخدم إلا مشاريعه وصوره.

## المستندات

- [GHARS — Greener Spaces with AI](<docs/GHARS  Greener Spaces with AI.pdf>)
- [غرس — عرض النموذج الأولي](<docs/غرس — عرض النموذج الأولي.pdf>)
- [ghars-ai-feature](docs/ghars-ai-feature.pdf)
- [ghars-backend-api](<docs/ghars-backend-api (1).pdf>)
- [التوثيق التقني](docs/TECHNICAL.md) · [اختبار الوظائف](اختبار-الوظيفة.md)

## الإعداد

فكرة وتصميم وتطوير: نُوره العيسي — معسكر اترا 2026

</div>

---

<a id="en"></a>

# Ghars

**Towards greener spaces with AI**

![Ghars home page](docs/screenshots/home.png)

## The idea

Many people in Riyadh want to green their rooftops, yards, balconies and school gardens, but don't know where to start: which plant suits the space, how much water and sun it needs, and whether it is growing well.

Ghars is a free Arabic platform that answers these questions from a single photo: it analyses the space with AI, suggests trusted plants suited to the hot, dry climate, and tracks their growth with photos over time.

## The three tools

- **Environmental Analyzer:** rates a photo of the space and answers to four questions (good, medium, or needs improvement) with practical notes.
- **Planting Advisor:** suggests 3 to 5 plants from the Riyadh plant guide with a reason for each, saved to a planting plan.
- **Growth Tracker:** compares the latest two photos, gives a report and three care tips, and reminds you to follow up every 14 days.

## Screenshots

| New space analysis                                  | Planting plan                                  |
| --------------------------------------------------- | ---------------------------------------------- |
| ![New space analysis](docs/screenshots/analyze.png) | ![Planting plan](docs/screenshots/plan.png)    |
| **Growth tracking**                                 | **My projects**                                |
| ![Growth tracking](docs/screenshots/growth.png)     | ![My projects](docs/screenshots/projects.png)  |
| **About Ghars**                                     | **Mobile**                                     |
| ![About Ghars](docs/screenshots/about.png)          | ![Home on mobile](docs/screenshots/mobile.png) |

## Tech stack

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-Auth_·_Postgres_·_Storage-3FCF8E?logo=supabase&logoColor=white) ![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel)

## Data source

All suggested plants come from the "Plants Guide for the Riyadh Region" published by the High Commission for the Development of Riyadh (1435 AH), with each plant's page number in the guide.

## Quick start

1. Download the Thmanyah fonts from [thmanyah.com](https://thmanyah.com) and place them in `app/fonts/` ([why?](docs/TECHNICAL.md#الهوية-البصرية): the font license does not allow including them in the repository).
2. `npm install`
3. Copy `.env.example` to `.env.local` (or leave the keys empty to run in demo mode with sample data).
4. `npm run dev`, then open http://localhost:3000

Full details (Supabase setup, data flow, tests and deployment) are in [docs/TECHNICAL.md](docs/TECHNICAL.md) (Arabic).

## Security

- The Gemini key is read on the server only; no secret key ever reaches the browser.
- Row Level Security (RLS) is enabled on every table, so each user sees only their own projects and photos.

## Documents

- [GHARS — Greener Spaces with AI](<docs/GHARS  Greener Spaces with AI.pdf>)
- [Ghars — prototype presentation](<docs/غرس — عرض النموذج الأولي.pdf>)
- [ghars-ai-feature](docs/ghars-ai-feature.pdf)
- [ghars-backend-api](<docs/ghars-backend-api (1).pdf>)
- [Technical documentation](docs/TECHNICAL.md) · [Functional test plan](اختبار-الوظيفة.md) (Arabic)

## Credits

Idea, design and development: Nourah Al-Essi — Etra Bootcamp 2026
