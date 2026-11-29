import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  fetchSurahList,
  fetchSurah,
  fetchAyahStudy,
  fetchRandomAyah,
  audioUrl,
  surahAudioUrl,
  TRANSLATIONS,
  RECITERS,
} from "@/lib/quran.server";
import { HADITH_BOOKS, fetchHadithPage, fetchHadithByNumber } from "@/lib/hadith.server";

const surahNumber = z.number().int().min(1).max(114);

export const getSurahList = createServerFn({ method: "GET" }).handler(async () => ({
  surahs: await fetchSurahList(),
  translations: TRANSLATIONS,
  reciters: RECITERS,
}));

export const getSurah = createServerFn({ method: "GET" })
  .validator(
    z.object({
      surah: surahNumber,
      translation: z.string().max(30).optional(),
      reciter: z.string().max(40).optional(),
    })
  )
  .handler(async ({ data }) => fetchSurah(data.surah, data.translation, data.reciter));

export const getAyahStudy = createServerFn({ method: "GET" })
  .validator(
    z.object({
      surah: surahNumber,
      ayah: z.number().int().min(1).max(300),
      translation: z.string().max(30).optional(),
    })
  )
  .handler(async ({ data }) => {
    const result = await fetchAyahStudy(data.surah, data.ayah, data.translation);
    return { ...result, audio: result.audio || audioUrl(result.ayah.number, "ar.alafasy") };
  });

export const getPracticeAyah = createServerFn({ method: "GET" })
  .validator(z.object({ translation: z.string().max(30).optional() }).optional())
  .handler(async ({ data }) => {
    const ayah = await fetchRandomAyah(data?.translation);
    const surahs = await fetchSurahList();
    const wrong = surahs
      .filter((s) => s.number !== ayah.surah.number)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((s) => ({ number: s.number, englishName: s.englishName }));
    return { ayah, options: wrong };
  });

export const getHadiths = createServerFn({ method: "GET" })
  .validator(
    z.object({
      book: z.string().max(20).optional(),
      lang: z.enum(["en", "fr"]).optional(),
      section: z.number().int().optional(),
      query: z.string().max(120).optional(),
      page: z.number().int().min(1).max(500).optional(),
    })
  )
  .handler(async ({ data }) => ({
    books: HADITH_BOOKS,
    ...(await fetchHadithPage({
      book: data.book,
      lang: data.lang,
      section: data.section,
      query: data.query,
      page: data.page,
    })),
  }));

export const getHadith = createServerFn({ method: "GET" })
  .validator(
    z.object({
      book: z.string().max(20),
      number: z.number().int().min(1),
      lang: z.enum(["en", "fr"]).optional(),
    })
  )
  .handler(async ({ data }) => {
    const hadith = await fetchHadithByNumber(data.book, data.number, data.lang);
    return { hadith, books: HADITH_BOOKS };
  });

export const getAudioUrls = createServerFn({ method: "GET" })
  .validator(z.object({ surah: surahNumber, reciter: z.string().max(40).optional() }))
  .handler(async ({ data }) => {
    const full = await fetchSurah(data.surah, undefined, data.reciter).catch(() => null);
    return {
      surahAudio: full?.surahAudio || surahAudioUrl(data.surah, data.reciter),
      reciters: RECITERS,
    };
  });

// ---------- Admin ----------

const assertAdmin = (user) => {
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Administrator access required"), { status: 403 });
  }
};

const monthKey = (value) => (value ? String(value).slice(0, 7) : "");

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const svc = context.getDb().asServiceRole;

    const [users, memorization, revisions, activityPage, adhkar, hadithFavorites, prefs] =
      await Promise.all([
        svc.entities.User.list(),
        svc.entities.Memorization.count({}),
        svc.entities.Revision.count({}),
        svc.entities.Activity.list({ sort: "-created_date", limit: 400 }),
        svc.entities.AdhkarItem.count({}),
        svc.entities.Favorite.count({ kind: "hadith" }),
        svc.entities.UserPreferences.count({}),
      ]);
    const activity = activityPage?.items ?? activityPage ?? [];

    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
    }

    const registrations = months.map((month) => ({
      month,
      count: users.filter((u) => monthKey(u.created_date) === month).length,
    }));

    const activityByDay = {};
    for (const a of activity) {
      const day = a.activity_date || String(a.created_date || "").slice(0, 10);
      if (!day) continue;
      activityByDay[day] = (activityByDay[day] || 0) + 1;
    }
    const activityTrend = Object.entries(activityByDay)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .slice(-14)
      .map(([day, count]) => ({ day, count }));

    const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10);
    const activeUsers = new Set(
      activity.filter((a) => (a.activity_date || "") >= sevenDaysAgo).map((a) => a.created_by_id)
    ).size;

    const recentActivity = activity.slice(0, 12).map((a) => ({
      id: a.id,
      type: a.type,
      label: a.label,
      date: a.created_date,
    }));

    return {
      totals: {
        users: users.length,
        activeUsers,
        onboarded: prefs,
        memorization,
        revisions,
        adhkar,
        hadithFavorites,
        activity: activity.length,
      },
      registrations,
      activityTrend,
      recentActivity,
    };
  });

export const listAppUsers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ query: z.string().max(120).optional() }).optional())
  .handler(async ({ context, data }) => {
    assertAdmin(context.user);
    const svc = context.getDb().asServiceRole;
    const users = await svc.entities.User.list({ sort: "-created_date", limit: 200 });
    const q = (data?.query || "").trim().toLowerCase();
    const filtered = q
      ? users.filter(
          (u) =>
            (u.full_name || "").toLowerCase().includes(q) ||
            (u.email || "").toLowerCase().includes(q)
        )
      : users;
    return {
      users: filtered.map((u) => ({
        id: u.id,
        full_name: u.full_name,
        email: u.email,
        role: u.role,
        created_date: u.created_date,
      })),
      total: filtered.length,
    };
  });

export const updateAppUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      full_name: z.string().max(120).optional(),
      role: z.enum(["user", "admin"]).optional(),
    })
  )
  .handler(async ({ context, data }) => {
    assertAdmin(context.user);
    const svc = context.getDb().asServiceRole;
    const patch = {};
    if (data.full_name !== undefined) patch.full_name = data.full_name;
    if (data.role !== undefined) patch.role = data.role;
    await svc.entities.User.update(data.id, patch);
    return { ok: true };
  });

export const deleteAppUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    assertAdmin(context.user);
    if (data.id === context.user.id) {
      throw Object.assign(new Error("You cannot delete your own account"), { status: 400 });
    }
    const svc = context.getDb().asServiceRole;
    await svc.entities.User.delete(data.id);
    return { ok: true };
  });