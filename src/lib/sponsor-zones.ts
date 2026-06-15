import { createClient } from "./supabase/client";

// Sponsor zone type with GeoJSON polygon
export interface SponsorZone {
  id: string;
  brand_name: string;
  brand_logo_url?: string;
  geojson: GeoJSON.Polygon;
  coupon_code: string;
  coupon_description: string;
  active: boolean;
  created_at: string;
}

// Brand colors for sponsor zones
export const SPONSOR_BRAND_COLORS: Record<string, string> = {
  Nike: "#ef4444", // red
  Adidas: "#3b82f6", // blue
  Gatorade: "#f97316", // orange
  "Under Armour": "#1f2937", // dark gray
};

// Demo sponsor zones around NYC
export const DEMO_SPONSOR_ZONES: SponsorZone[] = [
  {
    id: "sponsor-nike",
    brand_name: "Nike",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-73.985, 40.755],
        [-73.975, 40.755],
        [-73.975, 40.765],
        [-73.985, 40.765],
        [-73.985, 40.755],
      ]],
    },
    coupon_code: "NIKE-RUN-2024",
    coupon_description: "20% off running shoes",
    active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "sponsor-adidas",
    brand_name: "Adidas",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-73.990, 40.700],
        [-73.978, 40.700],
        [-73.978, 40.710],
        [-73.990, 40.710],
        [-73.990, 40.700],
      ]],
    },
    coupon_code: "ADIDAS-TERRA-24",
    coupon_description: "25% off Ultraboost",
    active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "sponsor-gatorade",
    brand_name: "Gatorade",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-73.975, 40.768],
        [-73.965, 40.768],
        [-73.965, 40.778],
        [-73.975, 40.778],
        [-73.975, 40.768],
      ]],
    },
    coupon_code: "GATORADE-RUN24",
    coupon_description: "Free Gatorade Energy+",
    active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "sponsor-underarmour",
    brand_name: "Under Armour",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-74.015, 40.705],
        [-74.005, 40.705],
        [-74.005, 40.715],
        [-74.015, 40.715],
        [-74.015, 40.705],
      ]],
    },
    coupon_code: "UA-TURF-2024",
    coupon_description: "$15 off $75+ order",
    active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
];

// Attempt to fetch sponsor zones from Supabase
async function fetchFromSupabase(): Promise<SponsorZone[] | null> {
  try {
    const supabase = createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("sponsor_zones")
      .select("*")
      .eq("active", true);

    if (error) {
      console.warn("Supabase sponsor zones fetch failed:", error.message);
      return null;
    }

    if (!data || data.length === 0) return null;

    return data.map((row: any) => ({
      id: row.id,
      brand_name: row.brand_name,
      brand_logo_url: row.brand_logo_url,
      geojson: row.geojson,
      coupon_code: row.coupon_code,
      coupon_description: row.coupon_description,
      active: row.active,
      created_at: row.created_at,
    }));
  } catch (err) {
    console.warn("Supabase sponsor zones fetch error:", err);
    return null;
  }
}

/**
 * Fetch sponsor zones - from Supabase if available, otherwise demo data
 */
export async function fetchSponsorZones(): Promise<SponsorZone[]> {
  const supabaseData = await fetchFromSupabase();
  if (supabaseData && supabaseData.length > 0) {
    return supabaseData;
  }
  return DEMO_SPONSOR_ZONES;
}