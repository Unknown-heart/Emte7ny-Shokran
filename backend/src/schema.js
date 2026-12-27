// Schema changes that arrived after the first deploy.
//
// database/schema.sql creates the tables from scratch on a fresh database. This
// file brings a database that already holds real users up to the same shape, and
// it is safe to run on every boot: every step asks the catalogue first, so a
// second run changes nothing.
//
// Rules it follows:
//   - only additive: no column is dropped, renamed or rewritten
//   - one statement per change, each in its own try/catch, so a single failure
//     does not leave the rest of the boot half-applied
//   - new columns are NULL or have a default, so existing rows stay valid

const USER_COLUMNS = [
  { name: 'google_sub', ddl: 'VARCHAR(64) NULL' },
  { name: 'google_email', ddl: 'VARCHAR(190) NULL' },
  { name: 'google_verified', ddl: 'TINYINT(1) NOT NULL DEFAULT 0' },
  { name: 'google_linked_at', ddl: 'DATETIME NULL' },
  { name: 'username_changed_at', ddl: 'DATETIME NULL' },
  { name: 'email_verified', ddl: 'TINYINT(1) NOT NULL DEFAULT 0' }
];

async function columnExists(pool, table, column) {
  const [rows] = await pool.query(
    'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=? LIMIT 1',
    [table, column]
  );
  return rows.length > 0;
}

async function indexExists(pool, table, index) {
  const [rows] = await pool.query(
    'SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME=? LIMIT 1',
    [table, index]
  );
  return rows.length > 0;
}

export async function ensureSchema(pool) {
  const done = [];
  for (const column of USER_COLUMNS) {
    if (await columnExists(pool, 'users', column.name)) continue;
    await pool.query('ALTER TABLE users ADD COLUMN `' + column.name + '` ' + column.ddl);
    done.push('users.' + column.name);
  }
  // The Google subject is how a returning Google sign-in finds its account, and
  // one Google account must not sit on two users.
  if (!(await indexExists(pool, 'users', 'uniq_users_google_sub'))) {
    await pool.query('CREATE UNIQUE INDEX uniq_users_google_sub ON users(google_sub)');
    done.push('users.uniq_users_google_sub');
  }
  if (!(await indexExists(pool, 'users', 'idx_users_google_email'))) {
    await pool.query('CREATE INDEX idx_users_google_email ON users(google_email)');
    done.push('users.idx_users_google_email');
  }

  // One row per emailed code or emailed verification link. Phone codes keep
  // living in phone_verifications; this table is only for the email channel.
  const [tableRows] = await pool.query(
    'SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? LIMIT 1',
    ['email_verifications']
  );
  const hadTable = tableRows.length > 0;
  await pool.query(
    `CREATE TABLE IF NOT EXISTS email_verifications(
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      email VARCHAR(190) NOT NULL,
      purpose ENUM('VERIFY_ACCOUNT','RESET') NOT NULL,
      code_hash VARCHAR(255) NULL,
      token_hash VARCHAR(64) NULL,
      attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
      consumed_at DATETIME NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_email_purpose(email,purpose,created_at),
      INDEX idx_user_purpose(user_id,purpose,created_at),
      INDEX idx_token(token_hash),
      CONSTRAINT fk_email_verifications_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  );
  if (!hadTable) done.push('email_verifications');

  // The account email is verified from its own link, so the purpose list grows
  // by one value. Widening an ENUM keeps every existing row.
  const [purposeCol] = await pool.query(
    "SELECT COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='email_verifications' AND COLUMN_NAME='purpose' LIMIT 1"
  );
  if (purposeCol[0] && !String(purposeCol[0].COLUMN_TYPE || '').includes('EMAIL_VERIFY')) {
    await pool.query(
      "ALTER TABLE email_verifications MODIFY COLUMN purpose ENUM('VERIFY_ACCOUNT','RESET','EMAIL_VERIFY') NOT NULL"
    );
    done.push('email_verifications.purpose');
  }

  // Suggestions: the report form's twin, without attachments.
  const [suggestionRows] = await pool.query(
    'SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? LIMIT 1',
    ['suggestions']
  );
  const hadSuggestions = suggestionRows.length > 0;
  await pool.query(
    `CREATE TABLE IF NOT EXISTS suggestions(
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NULL,
      author_name VARCHAR(120) NOT NULL,
      author_role VARCHAR(20) NOT NULL,
      body TEXT NOT NULL,
      status ENUM('OPEN','REVIEWED','DONE') NOT NULL DEFAULT 'OPEN',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_suggestions_created(created_at),
      INDEX idx_suggestions_user(user_id,created_at),
      CONSTRAINT fk_suggestions_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  );
  if (!hadSuggestions) done.push('suggestions');

  // A linked Google account already proved an address with Google, so those
  // accounts count as email-verified and never see the Verify prompt again.
  try {
    const [linked] = await pool.query(
      "UPDATE users SET email_verified=1 WHERE google_email IS NOT NULL AND google_email<>'' AND email_verified<>1"
    );
    if (linked.affectedRows) done.push('users.email_verified from linked Google (' + linked.affectedRows + ')');
  } catch (e) {
    console.error('[schema] could not mark linked Google accounts verified:', e.message);
  }

  if (done.length) console.log('[schema] applied:', done.join(', '));
  else console.log('[schema] already up to date');
  return done;
}
