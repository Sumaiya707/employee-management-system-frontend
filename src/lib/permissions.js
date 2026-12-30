// Main purpose: Checks user permissions, roles, and data scope from the session.

// Permission checks use only what the backend returned for the logged-in user
// (GET /api/auth/me → data.user.permissions). The backend checks every request
// again; these checks only decide what to show.

// Checks whether the user has one permission key.
export function hasPermission(user, key) {
  if (!user || !Array.isArray(user.permissions)) {
    return false
  }
  return user.permissions.includes(key)
}

export function hasAnyPermission(user, keys) {
  return keys.some((key) => hasPermission(user, key))
}

// Only Full-time employees may have the Department Head login role or head a
// department (backend: config/roles.js canBeDepartmentHead).
export function canBeDepartmentHead(employmentType) {
  return employmentType === 'full_time'
}

// "all" (organisation-wide), "self" (own records only) or "department"
// (Department Head: own records, plus Team Tasks for their department), from the role.
export function dataScope(user) {
  return (user && user.role && user.role.dataScope) || 'self'
}
