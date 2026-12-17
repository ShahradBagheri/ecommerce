-- Run against an existing PostgreSQL database before deploying the account changes.
-- Any duplicate aborts the transaction, preserving all original account rows.
BEGIN;
LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM users GROUP BY btrim(username) HAVING count(*) > 1)
       OR EXISTS (SELECT 1 FROM users WHERE nullif(btrim(email), '') IS NOT NULL
                  GROUP BY lower(btrim(email)) HAVING count(*) > 1)
       OR EXISTS (SELECT 1 FROM users GROUP BY translate(btrim(phone_number), ' -()', '')
                  HAVING count(*) > 1) THEN
        RAISE EXCEPTION 'Duplicate normalized account identifiers. Resolve the affected accounts before retrying.';
    END IF;
END $$;

UPDATE users
SET username = btrim(username), email = lower(nullif(btrim(email), '')),
    phone_number = translate(btrim(phone_number), ' -()', '')
WHERE (username, email, phone_number) IS DISTINCT FROM
      (btrim(username), lower(nullif(btrim(email), '')), translate(btrim(phone_number), ' -()', ''));

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'users'::regclass AND conname = 'uk_users_username') THEN
        ALTER TABLE users ADD CONSTRAINT uk_users_username UNIQUE (username);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'users'::regclass AND conname = 'uk_users_email') THEN
        ALTER TABLE users ADD CONSTRAINT uk_users_email UNIQUE (email);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'users'::regclass AND conname = 'uk_users_phone') THEN
        ALTER TABLE users ADD CONSTRAINT uk_users_phone UNIQUE (phone_number);
    END IF;
END $$;
COMMIT;
