import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseServer } from '@/lib/supabase/server';
import { coordsToGeoJSONPolygon, calculatePolygonArea } from '@/lib/geometry';
import { DEMO_TERRITORIES } from '@/lib/territories';

interface ClaimTerritoryBody {
  user_id: string;
  username: string;
  display_name: string;
  geojson: GeoJSON.Polygon;
  area: number;
  center_lat: number;
  center_lng: number;
  name?: string;
}

// Check if Supabase is configured
function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key && !url.includes('your-supabase') && key.includes('ey'));
}

// GET /api/territories - Fetch all territories
export async function GET() {
  try {
    // Try Supabase first
    if (isSupabaseConfigured()) {
      try {
        const supabase = createSupabaseServer();
        const { data, error } = await supabase
          .from('territories')
          .select(`
            id,
            user_id,
            area,
            center_lat,
            center_lng,
            created_at,
            geojson,
            name,
            users:user_id (
              username,
              display_name
            )
          `);

        if (error) {
          console.warn('Supabase territories fetch failed:', error.message);
        } else if (data && data.length > 0) {
          const territories = data.map((row: any) => ({
            id: row.id,
            user_id: row.user_id,
            username: row.users?.username ?? 'Unknown',
            display_name: row.users?.username ?? row.users?.display_name ?? 'Unknown',
            geojson: row.geojson,
            area: row.area,
            center_lat: row.center_lat,
            center_lng: row.center_lng,
            name: row.name,
            created_at: row.created_at,
          }));
          return NextResponse.json(territories);
        }
      } catch (err) {
        console.warn('Supabase fetch error:', err);
      }
    }

    // Fallback to demo territories
    return NextResponse.json(DEMO_TERRITORIES);
  } catch (error) {
    console.error('Error fetching territories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch territories' },
      { status: 500 }
    );
  }
}

// POST /api/territories - Claim a new territory
export async function POST(request: NextRequest) {
  try {
    const body: ClaimTerritoryBody = await request.json();

    // Validate required fields
    if (!body.user_id) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      );
    }

    if (!body.geojson || body.geojson.type !== 'Polygon') {
      return NextResponse.json(
        { error: 'geojson must be a valid Polygon' },
        { status: 400 }
      );
    }

    const area = typeof body.area === 'number' && body.area > 0 ? body.area : 0;
    if (area <= 0) {
      return NextResponse.json(
        { error: 'area must be greater than 0' },
        { status: 400 }
      );
    }

    // Try Supabase first
    if (isSupabaseConfigured()) {
      try {
        const supabase = createSupabaseServer();

        // Insert territory
        const { data: territory, error: territoryError } = await supabase
          .from('territories')
          .insert({
            user_id: body.user_id,
            name: body.name || null,
            geojson: body.geojson,
            area: body.area,
            center_lat: body.center_lat,
            center_lng: body.center_lng,
          })
          .select()
          .single();

        if (territoryError) {
          console.error('Error inserting territory:', territoryError);
          return NextResponse.json(
            { error: 'Failed to save territory' },
            { status: 500 }
          );
        }

        // Update user's total_territory and runs_count
        const { data: userData } = await supabase
          .from('users')
          .select('total_territory, runs_count')
          .eq('id', body.user_id)
          .single();

        if (userData) {
          await supabase
            .from('users')
            .update({
              total_territory: (userData.total_territory || 0) + body.area,
              runs_count: (userData.runs_count || 0) + 1,
            })
            .eq('id', body.user_id);
        }

        return NextResponse.json({
          ...territory,
          username: body.username,
          display_name: body.display_name,
        });
      } catch (err) {
        console.warn('Supabase insert error:', err);
      }
    }

    // Mock success response when Supabase not configured
    const mockTerritory = {
      id: `local-${Date.now()}`,
      user_id: body.user_id,
      username: body.username,
      display_name: body.display_name,
      geojson: body.geojson,
      area: body.area,
      center_lat: body.center_lat,
      center_lng: body.center_lng,
      name: body.name || null,
      created_at: new Date().toISOString(),
    };

    return NextResponse.json(mockTerritory, { status: 201 });
  } catch (error) {
    console.error('Error claiming territory:', error);
    return NextResponse.json(
      { error: 'Failed to claim territory' },
      { status: 500 }
    );
  }
}