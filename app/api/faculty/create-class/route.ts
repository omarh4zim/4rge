import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Double-lock: verify teacher role independently before any write
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'teacher') {
    return NextResponse.json(
      { error: 'Forbidden: Only faculty accounts can create classes.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const name = body?.name?.trim();

    if (!name) {
      return NextResponse.json(
        { error: 'Class name is required.' },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();

    // Generate unique 6-character alphanumeric uppercase join code
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let joinCode = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 10) {
      joinCode = Array.from({ length: 6 }, () =>
        chars[Math.floor(Math.random() * chars.length)]
      ).join('');

      const { data: existing } = await adminClient
        .from('classes')
        .select('id')
        .eq('join_code', joinCode)
        .maybeSingle();

      if (!existing) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      return NextResponse.json(
        { error: 'Failed to generate unique join code. Please try again.' },
        { status: 500 }
      );
    }

    const { data: newClass, error: insertError } = await adminClient
      .from('classes')
      .insert({
        name,
        join_code: joinCode,
        teacher_id: user.id,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      id: newClass.id,
      name: newClass.name,
      join_code: newClass.join_code,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Internal server error.' },
      { status: 500 }
    );
  }
}
