// ==========================================================================
// CRM ASSIGNMENT PERMISSIONS
// --------------------------------------------------------------------------
// Only these people may assign / re-assign / bulk-assign / configure
// auto-assign rules in the Free Seminar & After Seminar CRMs:
//   • SYSTEM_ADMIN / SUPER_ADMIN / ADMIN / DIRECTOR
//   • Manager or Assistant Manager of the "Class Coordination" department
// Coordinators (and every other staff member) can still use the CRM
// (chat, call, follow-up) but never see or call assignment actions.
// ==========================================================================

const normalizeRole = (role) => String(role || '').trim().toUpperCase().replace(/[\s-]+/g, '_');

const TOP_LEVEL_ROLES = ['SYSTEM_ADMIN', 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR'];
const MANAGER_ROLES = ['MANAGER', 'ASS_MANAGER', 'ASSISTANT_MANAGER', 'ASST_MANAGER', 'HEAD_MANAGER'];

const isClassCoordinationDept = (department) => {
    const d = String(department || '').trim().toLowerCase();
    return d.includes('class coordination') || d.includes('class_coordination') || d === 'coordination';
};

const canAssignLeads = (user) => {
    if (!user) return false;
    const role = normalizeRole(user.role);
    if (TOP_LEVEL_ROLES.includes(role)) return true;
    return MANAGER_ROLES.includes(role) && isClassCoordinationDept(user.department);
};

/** Express guard: 403 unless the caller may assign leads */
const requireAssignPermission = (req, res, next) => {
    if (canAssignLeads(req.user)) return next();
    return res.status(403).json({
        error: 'Only Class Coordination managers, assistant managers and system admins can assign leads.'
    });
};

module.exports = { canAssignLeads, requireAssignPermission, normalizeRole, isClassCoordinationDept };
