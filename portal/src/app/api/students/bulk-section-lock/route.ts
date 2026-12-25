import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffAction } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { broadcastMessage } from '@/lib/realtime';

const sectionFieldMap: Record<string, string> = {
  personal: 'isPersonalInfoLocked',
  family: 'isFamilyInfoLocked',
  address: 'isAddressInfoLocked',
};

const sectionLabelMap: Record<string, string> = {
  personal: 'Direct Contact Info',
  family: "Parents' Contact Details",
  address: 'Permanent Address',
};

export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffAction(req, 'manage_students', 'update');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const { section, locked, year, includeAlumni = false } = body as {
      section?: string;
      locked?: boolean;
      year?: number | string | null;
      includeAlumni?: boolean;
    };

    const field = section ? sectionFieldMap[section] : undefined;
    if (!field || typeof locked !== 'boolean') {
      return NextResponse.json(
        { error: 'Valid section (personal, family, address) and boolean locked are required.' },
        { status: 400 }
      );
    }

    const where: Record<string, any> = {};
    if (!includeAlumni) {
      where.isAlumni = false;
    }
    if (year && year !== 'all') {
      const parsedYear = parseInt(String(year), 10);
      if (!Number.isNaN(parsedYear)) where.year = parsedYear;
    }

    const result = await prisma.studentProfile.updateMany({
      where,
      data: { [field]: locked },
    });

    try {
      await broadcastMessage({
        channel: 'admin_updates',
        event: 'data-update',
        payload: { type: 'BULK_SECTION_LOCK', section, locked, count: result.count },
      });
    } catch {
      // Non-fatal broadcast failure
    }

    return NextResponse.json({
      updatedCount: result.count,
      section,
      locked,
      message: `${locked ? 'Locked' : 'Unlocked'} ${sectionLabelMap[section!]} for ${result.count} student${result.count === 1 ? '' : 's'}.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to update section locks' },
      { status: 500 }
    );
  }
}
