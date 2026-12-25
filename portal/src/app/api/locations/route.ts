import { NextRequest, NextResponse } from 'next/server';

const LGD_BASE = 'https://india-lgd-index-api.vercel.app/v1';
const LGD_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
};

interface LgdItem {
  code: string;
  name: string;
  state_code?: string;
  district_code?: string;
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/\b(buddh)\b/g, 'buddha')
    .replace(/[^a-z0-9]/g, '');

async function fetchLgd<T>(path: string): Promise<T[]> {
  const res = await fetch(`${LGD_BASE}${path}`, {
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return [];
  const json = await res.json();
  if (!json?.success || !Array.isArray(json.data)) return [];
  return json.data as T[];
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const level = searchParams.get('level');
  const stateParam = (searchParams.get('state') || '').trim();
  const districtParam = (searchParams.get('district') || '').trim();

  try {
    if (level === 'states') {
      const states = await fetchLgd<LgdItem>('/states');
      return NextResponse.json(
        { data: states.map((s) => ({ code: s.code, name: s.name })).sort((a, b) => a.name.localeCompare(b.name)) },
        { headers: LGD_CACHE_HEADERS }
      );
    }

    if (!stateParam) {
      return NextResponse.json({ data: [] });
    }

    const states = await fetchLgd<LgdItem>('/states');
    const targetState = states.find(
      (s) => s.code === stateParam || normalize(s.name) === normalize(stateParam)
    );
    if (!targetState) {
      return NextResponse.json({ data: [] });
    }

    if (level === 'districts') {
      const districts = await fetchLgd<LgdItem>(`/districts?state=${encodeURIComponent(targetState.code)}`);
      return NextResponse.json(
        { data: districts.map((d) => ({ code: d.code, name: d.name })).sort((a, b) => a.name.localeCompare(b.name)) },
        { headers: LGD_CACHE_HEADERS }
      );
    }

    if (!districtParam) {
      return NextResponse.json({ data: [] });
    }

    const districts = await fetchLgd<LgdItem>(`/districts?state=${encodeURIComponent(targetState.code)}`);
    const targetDistrict = districts.find(
      (d) =>
        d.code === districtParam ||
        normalize(d.name) === normalize(districtParam) ||
        normalize(d.name).includes(normalize(districtParam)) ||
        normalize(districtParam).includes(normalize(d.name))
    );
    if (!targetDistrict) {
      return NextResponse.json({ data: [] });
    }

    if (level === 'subdistricts') {
      const subdistricts = await fetchLgd<LgdItem>(
        `/subdistricts?district=${encodeURIComponent(targetDistrict.code)}`
      );
      return NextResponse.json(
        { data: subdistricts.map((s) => ({ code: s.code, name: s.name })).sort((a, b) => a.name.localeCompare(b.name)) },
        { headers: LGD_CACHE_HEADERS }
      );
    }

    if (level === 'blocks') {
      const blocks = await fetchLgd<LgdItem>(
        `/blocks?district=${encodeURIComponent(targetDistrict.code)}`
      );
      return NextResponse.json(
        { data: blocks.map((b) => ({ code: b.code, name: b.name })).sort((a, b) => a.name.localeCompare(b.name)) },
        { headers: LGD_CACHE_HEADERS }
      );
    }

    return NextResponse.json({ error: 'Invalid level parameter' }, { status: 400 });
  } catch {
    return NextResponse.json({ data: [], fallback: true });
  }
}
