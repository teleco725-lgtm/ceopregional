import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/compliance
export async function GET() {
  const items = await db.complianceItem.findMany({ orderBy: { law: 'asc' } });
  return NextResponse.json({ items, count: items.length });
}

// PATCH /api/compliance?id=...
export async function PATCH(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id requerido' }, { status: 400 });
  let body: any;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const data: any = { updatedAt: new Date() };
  for (const k of ['status', 'evidence', 'reviewedAt', 'title', 'description']) {
    if (body[k] !== undefined) data[k] = body[k];
  }
  if (body.reviewedAt) data.reviewedAt = new Date(body.reviewedAt);

  try {
    const updated = await db.complianceItem.update({ where: { id }, data });
    return NextResponse.json({ item: updated });
  } catch (e: any) {
    return NextResponse.json(safeError(e), { status: 500 });
  }
}
