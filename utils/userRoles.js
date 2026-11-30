function getUserRoles(user) {
  return [...new Set([user.role, ...(Array.isArray(user.roles) ? user.roles : [])].filter(Boolean))];
}

function hasRole(user, role) {
  return getUserRoles(user).includes(role);
}

function roleQuery(role) {
  return { $or: [{ role }, { roles: role }] };
}

module.exports = { getUserRoles, hasRole, roleQuery };
