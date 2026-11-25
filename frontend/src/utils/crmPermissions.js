// Mirrors backend/utils/crmPermissions.js — keep the two in sync.
// Assign / re-assign / bulk-assign / auto-assign rules are only for:
//   • SYSTEM_ADMIN / SUPER_ADMIN / ADMIN / DIRECTOR
//   • Manager or Assistant Manager of the Class Coordination department
// (The server enforces this too; this only hides the buttons.)

const norm = (v) => String(v || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
const TOP_LEVEL = ['SYSTEM_ADMIN', 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR'];
const MANAGERS = ['MANAGER', 'ASS_MANAGER', 'ASSISTANT_MANAGER', 'ASST_MANAGER', 'HEAD_MANAGER'];

export const isClassCoordinationDept = (department) => {
  const d = String(department || '').trim().toLowerCase();
  return d.includes('class coordination') || d.includes('class_coordination') || d === 'coordination';
};

export const canAssignLeadsClient = (user) => {
  if (!user) return false;
  const role = norm(user.role);
  if (TOP_LEVEL.includes(role)) return true;
  return MANAGERS.includes(role) && isClassCoordinationDept(user.department);
};

/** Staff who can own Free/After Seminar chats: coordinators of the Class Coordination department */
export const isCoordinationStaff = (staff) => {
  if (!staff) return false;
  const role = norm(staff.role);
  if (role.includes('COORDINATOR')) return true;
  return isClassCoordinationDept(staff.department) && !['PAPER_MARKER'].includes(role);
};
