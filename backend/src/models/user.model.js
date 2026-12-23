/**
 * User entity (table users) and its public JSON shape.
 * The password hash and the token version are never sent to the client.
 */
function toPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    status: row.status,
    country: row.country,
    bio: row.bio,
    createdAt: row.created_at,
  };
}

module.exports = { toPublicUser };
