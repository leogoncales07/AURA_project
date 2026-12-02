-- Apply after the existing wellness, progress and ASRS migrations.
-- aura_php is the application's existing LOGIN role. Its password is configured separately.
BEGIN;

GRANT authenticated TO aura_php WITH INHERIT FALSE, SET TRUE;
GRANT USAGE ON SCHEMA public TO aura_php;

-- Account tables are private. public.user_sessions holds wellness events.
CREATE SCHEMA IF NOT EXISTS aura_account;
REVOKE ALL ON SCHEMA aura_account FROM PUBLIC;
GRANT USAGE ON SCHEMA aura_account TO aura_php;

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
GRANT SELECT (id, avatar_url), UPDATE (avatar_url) ON public.users TO aura_php;
DROP POLICY IF EXISTS aura_php_own_avatar ON public.users;
CREATE POLICY aura_php_own_avatar ON public.users TO aura_php
    USING (id = NULLIF(current_setting('aura.user_id', true), ''))
    WITH CHECK (id = NULLIF(current_setting('aura.user_id', true), ''));

CREATE TABLE IF NOT EXISTS aura_account.user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    device_name TEXT,
    device_type TEXT,
    location TEXT,
    last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS aura_account_sessions_user ON aura_account.user_sessions(user_id);

CREATE TABLE IF NOT EXISTS aura_account.user_security (
    user_id TEXT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    totp_secret TEXT,
    totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    totp_enabled_at TIMESTAMPTZ,
    backup_codes JSONB
);

CREATE TABLE IF NOT EXISTS aura_account.oauth_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    provider_email TEXT,
    connected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, provider)
);

CREATE TABLE IF NOT EXISTS aura_account.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, UPDATE (revoked_at) ON aura_account.user_sessions TO aura_php;
GRANT SELECT (user_id), INSERT, UPDATE ON aura_account.user_security TO aura_php;
GRANT SELECT, DELETE ON aura_account.oauth_connections TO aura_php;
GRANT INSERT ON aura_account.audit_log TO aura_php;

DO $$
DECLARE table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY['user_sessions', 'user_security', 'oauth_connections', 'audit_log'] LOOP
        EXECUTE format('ALTER TABLE aura_account.%I ENABLE ROW LEVEL SECURITY', table_name);
        EXECUTE format('DROP POLICY IF EXISTS aura_php_own_account_rows ON aura_account.%I', table_name);
        EXECUTE format(
            'CREATE POLICY aura_php_own_account_rows ON aura_account.%I TO aura_php
             USING (user_id = nullif(current_setting(''aura.user_id'', true), ''''))
             WITH CHECK (user_id = nullif(current_setting(''aura.user_id'', true), ''''))',
            table_name
        );
    END LOOP;
END
$$;

COMMIT;
