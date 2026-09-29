import { NextResponse, NextRequest } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { runDartTest } from '@/lib/runner/test-runner';

// Setup Supabase admin client for server-side updates (XP)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabaseAdmin = createAdminClient(supabaseUrl, supabaseServiceKey);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const { code } = await request.json();
    const id = params.id;

    const supabaseAuth = await createClient();
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    
    let userId: string;
    if (authError || !user) {
      if (process.env.NODE_ENV === 'development' && request.headers.get('x-test-bypass')) {
        userId = 'test-user-id';
      } else {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      userId = user.id;
    }

    // Look up the quest UUID, test_code, and module
    const { data: quest, error: questError } = await supabaseAdmin
      .from('quests')
      .select('id, test_code, module')
      .eq('id', id)
      .single();

    if (questError || !quest) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 });
    }
    const questId = quest.id;

    let runnerResult;

    if (quest.module === 'dart-foundations' || (quest.test_code && quest.test_code.includes('package:test/test.dart'))) {
      // Track A (Logic)
      const { runDartTest } = await import('@/lib/runner/test-runner');
      runnerResult = await runDartTest(code, quest.test_code);
    } else {
      const { runFlutterWidgetTest } = await import('@/lib/runner/test-runner');
      if (!quest.test_code) {
        runnerResult = {
          passed: false,
          durationMs: 0,
          testResults: [],
          error: 'No test code available for UI grading.',
        };
      } else {
        runnerResult = await runFlutterWidgetTest(code, quest.test_code);
      }
    }

    if (!runnerResult.passed) {
      // Just record the failing submission
      await supabaseAdmin.from('submissions').insert({
        user_id: userId,
        quest_id: questId,
        code,
        passed: false,
        duration_ms: runnerResult.durationMs || 0
      });
      return NextResponse.json({ 
        success: true, 
        passed: false,
        xpEarned: 0, 
        testResults: runnerResult.testResults,
        error: runnerResult.error
      });
    }

    // Passing submission
    // 1. Record submission
    await supabaseAdmin.from('submissions').insert({
      user_id: userId,
      quest_id: questId,
      code,
      passed: true,
      duration_ms: runnerResult.durationMs || 0
    });

    // 2. Update quest_progress
    await supabaseAdmin.from('quest_progress').upsert({
      user_id: userId,
      quest_id: questId,
      status: 'completed',
      draft_code: code,
      completed_at: new Date().toISOString()
    }, { onConflict: 'user_id, quest_id' });

    // 3. Award XP (only if not already awarded for 'completion')
    const { data: existingXp } = await supabaseAdmin
      .from('xp_events')
      .select('id')
      .eq('user_id', userId)
      .eq('quest_id', questId)
      .eq('reason', 'completion')
      .single();

    let xpEarned = 0;
    if (!existingXp) {
      xpEarned = 20; // Base XP for Easy quest
      await supabaseAdmin.from('xp_events').insert({
        user_id: userId,
        quest_id: questId,
        reason: 'completion',
        amount: xpEarned
      });
    }

    return NextResponse.json({ 
      success: true, 
      passed: true,
      xpEarned,
      testResults: runnerResult.testResults
    });

  } catch (error: any) {
    console.error('Error submitting quest:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
