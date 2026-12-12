/** Nigerian states and which delivery zone each falls in. Safe anywhere. */

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT Abuja", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
] as const;

export type NigerianState = (typeof NIGERIAN_STATES)[number];

export type DeliveryZoneId = "lagos" | "rest";

export const isNigerianState = (s: string): s is NigerianState =>
  (NIGERIAN_STATES as readonly string[]).includes(s);

export const zoneForState = (state: NigerianState): DeliveryZoneId =>
  state === "Lagos" ? "lagos" : "rest";

export type DeliveryZone = { id: DeliveryZoneId; name: string; feeKobo: number; estimate: string };
