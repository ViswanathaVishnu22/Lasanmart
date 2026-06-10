import { pool } from "../db/pool.js";

export interface ProviderDashboardStats {
  leadsGeneratedThisMonth: number;
  leadsConvertedThisMonth: number;
}

export const getProviderDashboardStats = async (
  providerId: string,
): Promise<ProviderDashboardStats> => {
  const [leadsResult, projectsResult] = await Promise.all([
    pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM leads
       WHERE (provider_id = $1 OR platform_lead = TRUE)
         AND created_at >= date_trunc('month', NOW())`,
      [providerId],
    ),
    pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM projects
       WHERE provider_id = $1
         AND started_at >= date_trunc('month', NOW())`,
      [providerId],
    ),
  ]);

  return {
    leadsGeneratedThisMonth: Number(leadsResult.rows[0]?.count ?? 0),
    leadsConvertedThisMonth: Number(projectsResult.rows[0]?.count ?? 0),
  };
};
