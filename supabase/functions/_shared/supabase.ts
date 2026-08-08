import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2.109.0';

export function requiredEnvironment(name: string) {
  const value = Deno.env.get(name)?.trim();

  if (!value) {
    throw new Error(`Missing required server configuration: ${name}`);
  }

  return value;
}

export function createAdminClient(): SupabaseClient {
  return createClient(
    requiredEnvironment('SUPABASE_URL'),
    requiredEnvironment('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

export async function requireAuthenticatedUser(request: Request, admin: SupabaseClient): Promise<User> {
  const authorization = request.headers.get('Authorization');
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    throw new Error('Authentication required');
  }

  const { data, error } = await admin.auth.getUser(token);

  if (error || !data.user) {
    throw new Error('Your session has expired. Sign in and try again.');
  }

  return data.user;
}

