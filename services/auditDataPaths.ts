export const AUDIT_DATA_PATH = '/audit-data';
export const AUDIT_CATALOG_PATH = `${AUDIT_DATA_PATH}/catalog.json`;
export const AUDIT_ARCHIVE_PATH = `${AUDIT_DATA_PATH}/archive.json`;
export const auditDataPath = (boeId: string) => `${AUDIT_DATA_PATH}/${encodeURIComponent(boeId)}.json`;
