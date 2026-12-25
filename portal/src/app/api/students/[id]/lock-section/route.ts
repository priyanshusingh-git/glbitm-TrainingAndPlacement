import { NextRequest, NextResponse } from 'next/server';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';

// Map frontend section names to Prisma field names (only lockable student sections)
const sectionFieldMap: Record<string, string> = {
 personal: 'isPersonalInfoLocked',
 family: 'isFamilyInfoLocked',
 address: 'isAddressInfoLocked',
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
 const authResult = await authorizeStaffPermission(req, 'manage_students');
 if (authResult instanceof NextResponse) return authResult;

 const { id } = await params;

 try {
 const { section } = await req.json();
 const field = sectionFieldMap[section];

 if (!field) {
 return NextResponse.json(
 { error: `Invalid section '${section}'. Allowed: ${Object.keys(sectionFieldMap).join(', ')}` },
 { status: 400 }
 );
 }

 const data: any = {};
 data[field] = true;

 const updatedProfile = await prisma.studentProfile.update({
 where: { id },
 data,
 select: { userId: true } // Select userId for notification
 });

  // Create Notification
  const notification = await prisma.notification.create({
    data: {
       userId: updatedProfile.userId,
       title:"Section Locked 🔒",
       message: `Admin has locked the ${section} section of your profile.`,
       type:"WARNING"
    }
  });

  // Broadcast Event
  try {
    const { broadcastMessage } = await import('@/lib/realtime');
    await broadcastMessage({
      channel: `student-${updatedProfile.userId}`,
      event: 'data-update',
      payload: { type: 'LOCK_SECTION', section }
    });

    await broadcastMessage({
      channel: `user-${updatedProfile.userId}`,
      event: 'notification',
      payload: notification
    });
  } catch (e) {
    console.error("Broadcast failed", e);
  }

 return NextResponse.json({ message: `${section} section locked` });

 } catch (error) {
 return NextResponse.json({ error: 'Server error' }, { status: 500 });
 }
}
