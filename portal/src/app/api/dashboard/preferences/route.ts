import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { authorize } from '@/lib/auth-middleware'
import prisma from '@/lib/db'
import { logger } from '@/lib/logger'

const PREF_CATEGORY = 'DashboardPreferences'
const getKey = (userId: string) => `dashboard_prefs:${userId}`

const prefsSchema = z.object({
  order: z.array(z.string().min(1).max(64)).max(30),
  hidden: z.array(z.string().min(1).max(64)).max(30),
})

/**
 * GET /api/dashboard/preferences
 * Returns the signed-in non-student user's saved dashboard widget order & visibility.
 * Explicitly forbidden for STUDENT role.
 */
export async function GET(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'TRAINER', 'RECRUITER'])
  if (authResult instanceof NextResponse) return authResult

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: getKey(authResult.id) },
      select: { value: true },
    })

    if (!setting?.value) {
      return NextResponse.json({ order: [], hidden: [] })
    }

    const parsed = JSON.parse(setting.value)
    return NextResponse.json({
      order: Array.isArray(parsed?.order) ? parsed.order : [],
      hidden: Array.isArray(parsed?.hidden) ? parsed.hidden : [],
    })
  } catch (error) {
    logger.error('GET Dashboard Preferences Error:', error)
    return NextResponse.json({ order: [], hidden: [] })
  }
}

/**
 * PUT /api/dashboard/preferences
 * Persists the signed-in non-student user's dashboard layout to SystemSetting.
 */
export async function PUT(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'TRAINER', 'RECRUITER'])
  if (authResult instanceof NextResponse) return authResult

  try {
    const body = await req.json()
    const parsed = prefsSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid dashboard preferences payload' },
        { status: 400 }
      )
    }

    const cleanOrder = Array.from(new Set(parsed.data.order))
    const cleanHidden = Array.from(new Set(parsed.data.hidden))
    const value = JSON.stringify({ order: cleanOrder, hidden: cleanHidden })

    await prisma.systemSetting.upsert({
      where: { key: getKey(authResult.id) },
      update: { value, category: PREF_CATEGORY },
      create: { key: getKey(authResult.id), value, category: PREF_CATEGORY },
    })

    return NextResponse.json({ order: cleanOrder, hidden: cleanHidden })
  } catch (error) {
    logger.error('PUT Dashboard Preferences Error:', error)
    return NextResponse.json({ error: 'Failed to save dashboard preferences' }, { status: 500 })
  }
}

/**
 * DELETE /api/dashboard/preferences
 * Resets the signed-in non-student user's dashboard layout back to default.
 */
export async function DELETE(req: NextRequest) {
  const authResult = await authorize(req, ['ADMIN', 'TRAINER', 'RECRUITER'])
  if (authResult instanceof NextResponse) return authResult

  try {
    await prisma.systemSetting.deleteMany({
      where: { key: getKey(authResult.id) },
    })
    return NextResponse.json({ order: [], hidden: [] })
  } catch (error) {
    logger.error('DELETE Dashboard Preferences Error:', error)
    return NextResponse.json({ error: 'Failed to reset dashboard preferences' }, { status: 500 })
  }
}
