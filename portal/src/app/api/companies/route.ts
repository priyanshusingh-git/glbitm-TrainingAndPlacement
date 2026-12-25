import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { authorize, authorizeStaffAction } from '@/lib/auth-middleware';
import prisma from '@/lib/db';
import { logger } from '@/lib/logger';
import { generateStrongPassword } from '@/lib/password';
import { sendRecruiterWelcomeEmail } from '@/services/email.service';
import { broadcastMessage } from '@/lib/realtime';

export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'STUDENT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const companies = await prisma.company.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            placementDrives: true,
            contacts: true,
            panels: true,
          },
        },
        contacts: {
          where: { isPrimary: true },
          take: 1,
          select: { name: true, email: true, phone: true, designation: true },
        },
      },
    });

    const mappedCompanies = companies.map((c) => ({
      ...c,
      hires: c._count?.placementDrives || 0,
      primaryContact: c.contacts[0] || null,
    }));

    return NextResponse.json(mappedCompanies);
  } catch (error) {
    logger.error('GET Companies Error:', error);
    return NextResponse.json({ error: 'Failed to fetch companies' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authResult = await authorizeStaffAction(req, 'manage_companies', 'create');
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const {
      name,
      industry,
      location,
      website,
      contactPerson,
      email,
      phone,
      status,
      tier,
      notes,
      createPortalLogin,
    } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 });
    }

    const cleanEmail = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null;
    const company = await prisma.company.create({
      data: {
        name: name.trim(),
        industry: industry?.trim() || null,
        location: location?.trim() || null,
        website: website?.trim() || null,
        contactPerson: contactPerson?.trim() || null,
        email: cleanEmail,
        phone: phone?.trim() || null,
        status: status || 'Active',
        tier: tier?.trim() || null,
        notes: notes?.trim() || null,
      },
    });

    let credentials: { email: string; password: string } | null = null;
    let linkedUserId: string | null = null;

    if (cleanEmail && createPortalLogin) {
      const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (!existingUser) {
        const password = generateStrongPassword(12);
        const hashedPassword = await bcrypt.hash(password, 10);
        const recruiter = await prisma.user.create({
          data: {
            name: contactPerson?.trim() || `${company.name} HR`,
            email: cleanEmail,
            password: hashedPassword,
            role: 'RECRUITER',
            mustChangePassword: true,
          },
        });
        linkedUserId = recruiter.id;
        credentials = { email: cleanEmail, password };
        await sendRecruiterWelcomeEmail({
          email: cleanEmail,
          name: recruiter.name || company.name,
          password,
          companyName: company.name,
          designation: 'Primary HR',
        }).catch(() => {});
      } else {
        linkedUserId = existingUser.id;
      }
    }

    if (cleanEmail) {
      await prisma.companyContact.create({
        data: {
          companyId: company.id,
          name: contactPerson?.trim() || `${company.name} HR`,
          designation: 'Primary HR',
          email: cleanEmail,
          phone: phone?.trim() || null,
          isPrimary: true,
          userId: linkedUserId,
        },
      }).catch(() => {});
    }

    await broadcastMessage({ channel: 'admin_updates', event: 'companies_updated', payload: { id: company.id } }).catch(() => {});

    return NextResponse.json({ ...company, credentials }, { status: 201 });
  } catch (error) {
    logger.error('POST Company Error:', error);
    return NextResponse.json({ error: 'Failed to create company' }, { status: 500 });
  }
}
