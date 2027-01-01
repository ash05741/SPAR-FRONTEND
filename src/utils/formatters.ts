/**
 * Pure formatting and progression helpers matching spar-backend/src/modules/watchers/progression.service.ts.
 */

export interface RankTierInfo {
  label: string;
  badgeBg: string;
  badgeText: string;
}

/** Maps a numeric fighter rank score to its display tier label and badge colors. */
export function getRankTier(rank: number): RankTierInfo {
  if (rank >= 1800) {
    return { label: "APEX", badgeBg: "bg-[#FF3366]", badgeText: "text-white" };
  }
  if (rank >= 1650) {
    return { label: "PLATINUM", badgeBg: "bg-[#00F0FF]", badgeText: "text-black" };
  }
  if (rank >= 1520) {
    return { label: "GOLD III", badgeBg: "bg-[#FFE600]", badgeText: "text-black" };
  }
  if (rank >= 1380) {
    return { label: "GOLD II", badgeBg: "bg-[#FFF176]", badgeText: "text-black" };
  }
  if (rank >= 1250) {
    return { label: "GOLD I", badgeBg: "bg-[#FEF08A]", badgeText: "text-black" };
  }
  if (rank >= 1120) {
    return { label: "SILVER III", badgeBg: "bg-[#E2E8F0]", badgeText: "text-black" };
  }
  if (rank >= 1000) {
    return { label: "SILVER II", badgeBg: "bg-[#F1F5F9]", badgeText: "text-black" };
  }
  return { label: "BRONZE", badgeBg: "bg-[#FDBA74]", badgeText: "text-black" };
}

export function cmToFeetInches(cm: number): string {
  const totalInches = cm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return `${feet}'${inches}"`;
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462);
}

export function getWeightClass(weightKg: number): string {
  if (weightKg < 57) return "FLYWEIGHT";
  if (weightKg < 63) return "FEATHERWEIGHT";
  if (weightKg < 70) return "LIGHTWEIGHT";
  if (weightKg < 77) return "WELTERWEIGHT";
  if (weightKg < 86) return "MIDDLEWEIGHT";
  if (weightKg < 96) return "LIGHT HEAVYWEIGHT";
  return "HEAVYWEIGHT";
}

export function getWinRate(wins: number, losses: number): number {
  const total = wins + losses;
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatCityDisplay(city: string): string {
  const map: Record<string, string> = {
    "brooklyn": "BROOKLYN, NY",
    "brooklyn, ny": "BROOKLYN, NY",
    "manhattan": "MANHATTAN, NY",
    "tokyo": "TOKYO, JP",
    "london": "LONDON, UK",
  };
  const key = city.toLowerCase().trim();
  return map[key] ?? city.toUpperCase();
}

export function calculateWatcherTier(totalMatches: number, conductScore: number): 0 | 1 | 2 | 3 {
  if (conductScore < 80) return 0;
  if (totalMatches >= 30) return 3;
  if (totalMatches >= 15) return 2;
  if (totalMatches >= 5) return 1;
  return 0;
}

export function watcherTierLabel(tier: 0 | 1 | 2 | 3): string {
  switch (tier) {
    case 3:
      return "TIER 3 • MARSHAL";
    case 2:
      return "TIER 2 • REFEREE";
    case 1:
      return "TIER 1 • WATCHER";
    default:
      return "FIGHTER ONLY";
  }
}
