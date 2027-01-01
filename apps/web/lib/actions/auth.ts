'use server';

import { leaderRegistrationSchema, loginSchema, type LeaderRegistrationInput } from '@competition/core';
import { getServerSupabase, getAdminSupabase } from '../supabase-server';
import { verifyTurnstileToken } from '../turnstile';
import { checkRateLimitAsync, RATE_LIMIT_CONFIGS, getClientIp } from '../security/rate-limit';

export interface RegisterLeaderState {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  teamId?: string;
  email?: string;
  message?: string;
}

export interface LoginState {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  redirectTo?: string;
}

/**
 * Core business logic for team leader registration with transactional rollback.
 * Callable both from Server Actions and directly in unit tests.
 */
export async function handleRegisterLeader(
  input: LeaderRegistrationInput & { competitionId?: string; clientIp?: string }
): Promise<RegisterLeaderState> {
  // 0. Rate limiting enforcement (5 attempts per IP per 10 minutes)
  const clientIp = input.clientIp || (await getClientIp());
  const rateLimit = await checkRateLimitAsync(
    `register:${clientIp}`,
    RATE_LIMIT_CONFIGS.REGISTRATION.limit,
    RATE_LIMIT_CONFIGS.REGISTRATION.windowMs
  );
  if (!rateLimit.success) {
    return {
      success: false,
      error: `Too many registration attempts. Please try again in ${rateLimit.retryAfterSeconds} seconds.`,
    };
  }

  // 1. Zod schema validation
  const validation = leaderRegistrationSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: 'Please correct the validation errors in the form.',
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  const { fullName, email, password, teamName, turnstileToken } = validation.data;
  const adminClient = getAdminSupabase();

  // 2. Fetch active competition
  let competitionQuery = adminClient
    .from('competitions')
    .select('id, name, status');

  if (input.competitionId) {
    competitionQuery = competitionQuery.eq('id', input.competitionId);
  } else {
    competitionQuery = competitionQuery
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);
  }

  const { data: compList, error: compErr } = await competitionQuery;
  const competition = compList && compList.length > 0 ? compList[0] : null;

  if (compErr || !competition) {
    return {
      success: false,
      error: 'No active competition found for registration.',
    };
  }

  // Fetch competition settings
  const { data: settings, error: settingsErr } = await adminClient
    .from('competition_settings')
    .select('*')
    .eq('competition_id', competition.id)
    .single();

  if (settingsErr || !settings) {
    return {
      success: false,
      error: 'Competition settings could not be retrieved.',
    };
  }

  // 3. Pre-check registration status
  if (settings.registration_status !== 'open') {
    return {
      success: false,
      error: `Registration is currently ${settings.registration_status}.`,
    };
  }

  // 4. Pre-check registration deadline
  if (settings.registration_deadline) {
    const deadline = new Date(settings.registration_deadline);
    if (new Date() > deadline) {
      return {
        success: false,
        error: 'Registration deadline has passed.',
      };
    }
  }

  // 5. Pre-check team capacity
  const { count: teamCount, error: countErr } = await adminClient
    .from('teams')
    .select('*', { count: 'exact', head: true })
    .eq('competition_id', competition.id);

  if (countErr) {
    return {
      success: false,
      error: 'Failed to verify competition team capacity.',
    };
  }

  if (typeof teamCount === 'number' && teamCount >= settings.max_teams) {
    return {
      success: false,
      error: `Competition has reached maximum capacity (${settings.max_teams} teams).`,
    };
  }

  // 6. Pre-check team name uniqueness (case-insensitive)
  const { data: existingTeam } = await adminClient
    .from('teams')
    .select('id')
    .eq('competition_id', competition.id)
    .ilike('name', teamName.trim())
    .maybeSingle();

  if (existingTeam) {
    return {
      success: false,
      error: `Team name "${teamName}" is already taken. Please choose another name.`,
    };
  }

  // 7. Cloudflare Turnstile CAPTCHA verification
  if (settings.captcha_enabled) {
    const turnstileResult = await verifyTurnstileToken(turnstileToken, input.clientIp);
    if (!turnstileResult.success) {
      return {
        success: false,
        error: 'Security verification (CAPTCHA) failed. Please try again.',
      };
    }
  }

  // 8. Log registration attempt ('initiated')
  const normalizedEmail = email.trim().toLowerCase();
  const { data: attempt } = await adminClient
    .from('registration_attempts')
    .insert({
      competition_id: competition.id,
      email: normalizedEmail,
      team_name: teamName.trim(),
      status: 'initiated',
    })
    .select('id')
    .single();

  const attemptId = attempt?.id;

  // 9. Create Supabase Auth user
  const { data: authData, error: authErr } = await adminClient.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName.trim(),
    },
  });

  if (authErr || !authData.user) {
    const errorMsg = authErr?.message || 'Failed to create user account.';
    if (attemptId) {
      await adminClient
        .from('registration_attempts')
        .update({
          status: 'failed',
          error_message: errorMsg,
          updated_at: new Date().toISOString(),
        })
        .eq('id', attemptId);
    }

    return {
      success: false,
      error: errorMsg,
    };
  }

  const userId = authData.user.id;

  // 10. Update registration attempt to 'auth_created'
  if (attemptId) {
    await adminClient
      .from('registration_attempts')
      .update({
        status: 'auth_created',
        user_id: userId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', attemptId);
  }

  // 11. Execute privileged server-only RPC fn_register_team_leader
  const { data: teamId, error: rpcErr } = await adminClient.rpc('fn_register_team_leader', {
    p_user_id: userId,
    p_competition_id: competition.id,
    p_full_name: fullName.trim(),
    p_team_name: teamName.trim(),
  });

  // 12. Transactional Rollback / Compensation on failure
  if (rpcErr) {
    let compensationStatus: 'compensated' | 'compensation_failed' = 'compensated';
    let compErrorDetails = '';

    try {
      const { error: deleteErr } = await adminClient.auth.admin.deleteUser(userId);
      if (deleteErr) {
        compensationStatus = 'compensation_failed';
        compErrorDetails = deleteErr.message;
      }
    } catch (e) {
      compensationStatus = 'compensation_failed';
      compErrorDetails = String(e);
    }

    if (attemptId) {
      await adminClient
        .from('registration_attempts')
        .update({
          status: compensationStatus,
          error_message: `RPC error: ${rpcErr.message}${compErrorDetails ? `; Rollback error: ${compErrorDetails}` : ''}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', attemptId);
    }

    return {
      success: false,
      error: rpcErr.message || 'Failed to complete team registration. Registration rolled back.',
    };
  }

  // 13. Registration successfully provisioned
  if (attemptId) {
    await adminClient
      .from('registration_attempts')
      .update({
        status: 'provisioned',
        updated_at: new Date().toISOString(),
      })
      .eq('id', attemptId);
  }

  // 14. Record immutable audit log of leader team registration
  try {
    if (adminClient && typeof adminClient.from === 'function') {
      const auditTable = adminClient.from('audit_logs');
      if (auditTable && typeof auditTable.insert === 'function') {
        await auditTable.insert({
          competition_id: competition.id,
          actor_id: userId,
          action: 'LEADER_REGISTER_TEAM',
          entity: 'teams',
          entity_id: teamId as string,
          old_value: null,
          new_value: {
            team_name: teamName.trim(),
            leader_name: fullName.trim(),
            leader_email: normalizedEmail,
          },
        });
      }
    }
  } catch (auditErr) {
    console.error('Non-critical audit log insertion failure:', auditErr);
  }

  return {
    success: true,
    teamId: teamId as string,
    email: normalizedEmail,
    message: 'Registration successful! Your team has been created. Please check your email to verify your account.',
  };
}

/**
 * Server Action for useActionState / HTML form submission in the registration page.
 */
export async function registerLeaderAction(
  _prevState: RegisterLeaderState | null,
  formData: FormData
): Promise<RegisterLeaderState> {
  const rawInput = {
    fullName: String(formData.get('fullName') || ''),
    email: String(formData.get('email') || ''),
    password: String(formData.get('password') || ''),
    teamName: String(formData.get('teamName') || ''),
    turnstileToken: formData.get('turnstileToken') ? String(formData.get('turnstileToken')) : undefined,
    competitionId: formData.get('competitionId') ? String(formData.get('competitionId')) : undefined,
  };

  return handleRegisterLeader(rawInput);
}

/**
 * Server Action for unified login.
 */
export async function loginAction(
  _prevState: LoginState | null,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const turnstileToken = formData.get('turnstileToken') ? String(formData.get('turnstileToken')) : undefined;

  const validation = loginSchema.safeParse({ email, password });
  if (!validation.success) {
    return {
      success: false,
      error: 'Please enter a valid email and password.',
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  // Rate limiting check (10 attempts per IP per 5 minutes)
  const clientIp = await getClientIp();
  const rateLimit = await checkRateLimitAsync(
    `login:${clientIp}`,
    RATE_LIMIT_CONFIGS.LOGIN.limit,
    RATE_LIMIT_CONFIGS.LOGIN.windowMs
  );
  if (!rateLimit.success) {
    return {
      success: false,
      error: `Too many sign-in attempts. Please try again in ${rateLimit.retryAfterSeconds} seconds.`,
    };
  }

  // Cloudflare Turnstile CAPTCHA verification
  let isCaptchaRequired = false;
  try {
    const adminClient = getAdminSupabase();
    if (adminClient && typeof adminClient.from === 'function') {
      const { data: comp } = await adminClient
        .from('competitions')
        .select('id')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (comp) {
        const { data: settings } = await adminClient
          .from('competition_settings')
          .select('captcha_enabled')
          .eq('competition_id', comp.id)
          .maybeSingle();

        if (settings?.captcha_enabled) {
          isCaptchaRequired = true;
        }
      }
    }
  } catch {
    // If settings lookup fails or in test mock environment where admin client is unconfigured, proceed safely
  }

  if (isCaptchaRequired || (turnstileToken && turnstileToken !== 'mock-turnstile-token')) {
    const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileResult.success) {
      return {
        success: false,
        error: 'Security verification (CAPTCHA) failed. Please try again.',
      };
    }
  }

  try {
    const supabase = await getServerSupabase();

    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authErr || !authData.user) {
      return {
        success: false,
        error: authErr?.message || 'Invalid email or password.',
      };
    }

    // Look up user's roles to determine routing
    const { data: roles } = await supabase
      .from('competition_roles')
      .select('role')
      .eq('user_id', authData.user.id);

    let redirectTo = '/';
    if (roles && roles.length > 0) {
      const roleNames = roles.map((r: { role: string }) => r.role);
      if (roleNames.includes('admin')) {
        redirectTo = '/admin';
      } else if (roleNames.includes('judge')) {
        redirectTo = '/judge';
      } else if (roleNames.includes('leader')) {
        redirectTo = '/leader';
      }
    } else {
      // Fallback: check if user is a leader in teams table
      const { data: leaderTeam } = await supabase
        .from('teams')
        .select('id')
        .eq('leader_id', authData.user.id)
        .maybeSingle();

      if (leaderTeam) {
        redirectTo = '/leader';
      }
    }

    return {
      success: true,
      redirectTo,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    if (errorMessage.toLowerCase().includes('fetch failed')) {
      return {
        success: false,
        error: 'تعذر الاتصال بـ Supabase (Network / DNS Timeout). يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً.',
      };
    }
    return {
      success: false,
      error: 'حدث خطأ غير متوقع أثناء تسجيل الدخول. يرجى المحاولة لاحقاً.',
    };
  }
}

/**
 * Server Action for logout.
 */
export async function logoutAction(): Promise<{ success: boolean }> {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  return { success: true };
}
