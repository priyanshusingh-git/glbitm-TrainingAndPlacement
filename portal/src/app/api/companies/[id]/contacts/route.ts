import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { authorizeStaffPermission } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { generateStrongPassword } from '@/lib/password';
import { sendRecruiterWelcomeEmail } from '@/services/email.service';
import { logAudit } from '@/services/audit.service';
import { broadcastMessage } from '@/lib/realtime';

/**
 * POST /api/companies/[id]/contacts - Add an HR contact (and optionally create a Recruiter portal login)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_companies');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: companyId } = await params;
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const designation = typeof body.designation === 'string' && body.designation.trim() ? body.designation.trim() : 'HR Contact';
    const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null;
    const isPrimary = Boolean(body.isPrimary);
    const createPortalLogin = Boolean(body.createPortalLogin);

    if (!name || !email) {
      return NextResponse.json({ error: 'Contact name and email are required' }, { status: 400 });
    }

    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    let userId: string | null = null;
    let credentials: { email: string; password: string } | null = null;

    if (createPortalLogin) {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        userId = existingUser.id;
      } else {
        const password = generateStrongPassword(12);
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
          data: {
            name,
            email,
            password: hashedPassword,
            role: 'RECRUITER',
            mustChangePassword: true,
          },
        });
        userId = user.id;
        credentials = { email, password };
        await sendRecruiterWelcomeEmail({
          email,
          name,
          password,
          companyName: company.name,
          designation: designation || undefined,
        }).catch(() => {});
      }
    }

    if (isPrimary) {
      await prisma.companyContact.updateMany({ where: { companyId }, data: { isPrimary: false } });
      await prisma.company.update({
        where: { id: companyId },
        data: { contactPerson: name, email, phone: phone || company.phone },
      });
    }

    const contact = await prisma.companyContact.upsert({
      where: { companyId_email: { companyId, email } },
      update: { name, designation, phone, isPrimary, ...(userId ? { userId } : {}) },
      create: { companyId, name, designation, email, phone, isPrimary, userId },
    });

    await logAudit({
      action: 'CREATE',
      entityType: 'RECRUITER',
      entityId: contact.id,
      performedById: authResult.id,
      details: { kind: 'COMPANY_CONTACT', companyId, email, createPortalLogin },
    });

    await broadcastMessage({ channel: 'admin_updates', event: 'companies_updated', payload: { companyId } }).catch(() => {});

    return NextResponse.json({ contact, credentials }, { status: 201 });
  } catch (error: any) {
    logger.error('POST Company Contact Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to add HR contact' }, { status: 500 });
  }
}

/**
 * DELETE /api/companies/[id]/contacts?contactId=...
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeStaffPermission(req, 'manage_companies');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id: companyId } = await params;
    const contactId = new URL(req.url).searchParams.get('contactId');
    if (!contactId) {
      return NextResponse.json({ error: 'contactId is required' }, { status: 400 });
    }

    await prisma.companyContact.delete({ where: { id: contactId } });
    await broadcastMessage({ channel: 'admin_updates', event: 'companies_updated', payload: { companyId } }).catch(() => {});

    return NextResponse.json({ message: 'Contact removed' });
  } catch (error: any) {
    logger.error('DELETE Company Contact Error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to remove contact' }, { status: 500 });
  }
}
