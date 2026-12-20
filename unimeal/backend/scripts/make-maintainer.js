// DAT-2: give a user the data maintainer role.
// Usage: npm run make-maintainer -- someone@example.com
// Read backend/.env, the same settings the server uses
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const pool = require("../config/db");

const email = process.argv[2];
if (!email) {
  console.error("Usage: npm run make-maintainer -- someone@example.com");
  process.exit(1);
}

pool.query("UPDATE users SET role = 'maintainer' WHERE LOWER(email) = LOWER($1) RETURNING display_name, email", [email])
  .then((r) => {
    if (r.rowCount === 0) { console.error(`No user with email ${email}.`); process.exitCode = 1; }
    else console.log(`${r.rows[0].display_name} (${r.rows[0].email}) is now a data maintainer.`);
  })
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => pool.end());
