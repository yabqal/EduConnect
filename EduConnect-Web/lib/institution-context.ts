import {
  fetchInstitutionStats,
  type InstitutionProfile,
  type InstitutionStats,
} from "@/lib/api/institution";

let cachedProfile: InstitutionProfile | null = null;
let cachedStats: InstitutionStats | null = null;
let profilePromise: Promise<InstitutionProfile> | null = null;
let statsPromise: Promise<InstitutionStats> | null = null;

export const clearInstitutionCache = () => {
  cachedProfile = null;
  cachedStats = null;
  profilePromise = null;
  statsPromise = null;
};

export const getCachedInstitutionProfile = () => cachedProfile;
export const getCachedInstitutionStats = () => cachedStats;

export const setCachedInstitutionProfile = (profile: InstitutionProfile) => {
  cachedProfile = profile;
};

export const setCachedInstitutionStats = (stats: InstitutionStats) => {
  cachedStats = stats;
};

export const getInstitutionProfilePromise = () => profilePromise;
export const setInstitutionProfilePromise = (promise: Promise<InstitutionProfile> | null) => {
  profilePromise = promise;
};

export const getInstitutionStatsPromise = () => statsPromise;
export const setInstitutionStatsPromise = (promise: Promise<InstitutionStats> | null) => {
  statsPromise = promise;
};

/** Deduplicated stats fetch shared by dashboard and other institution pages. */
export const loadInstitutionStats = (): Promise<InstitutionStats> => {
  const cached = getCachedInstitutionStats();
  if (cached) return Promise.resolve(cached);

  const existing = getInstitutionStatsPromise();
  if (existing) return existing;

  const request = fetchInstitutionStats().then((stats) => {
    setCachedInstitutionStats(stats);
    return stats;
  });

  setInstitutionStatsPromise(request);
  return request.finally(() => setInstitutionStatsPromise(null));
};
