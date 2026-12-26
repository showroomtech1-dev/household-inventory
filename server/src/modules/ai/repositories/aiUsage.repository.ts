import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { KeyUsageDTO, UsageEntry, UsageReportDTO } from "../dto/ai.dto";
import { AiUsageLog } from "../entities/aiUsageLog.entity";

export class AiUsageRepository extends BaseRepository<AiUsageLog> {
  static Instance = new AiUsageRepository();
  private constructor() {
    super(AiUsageLog);
  }

  async record(entry: UsageEntry): Promise<void> {
    await this.create(entry);
  }

  /** Per key and model since a moment. A limit counts as hit only while nothing has worked after it. */
  perKey(credentialIds: string[], since: Date): Promise<KeyUsageDTO[]> {
    return this.sql(
      `SELECT credential_id AS "credentialId", model, count(*)::int AS requests, sum(input_tokens::bigint + output_tokens)::float8 AS tokens,
              CASE WHEN max(created_at) FILTER (WHERE error_kind IN ('account','rate_limit')) > coalesce(max(created_at) FILTER (WHERE status = 'ok'), '-infinity')
                   THEN max(created_at) FILTER (WHERE error_kind IN ('account','rate_limit')) END AS "limitHitAt"
         FROM ai_usage_logs WHERE credential_id = ANY($1) AND created_at >= $2
        GROUP BY credential_id, model ORDER BY requests DESC LIMIT 200`,
      [credentialIds, since],
    );
  }

  /** Use of the shared keys. An attempt that a backup model took over isn't counted again. */
  async platformReport(days: number): Promise<UsageReportDTO> {
    const where = `key_source = 'platform' AND NOT superseded AND created_at >= now() - make_interval(days => $1)`;
    const tokens = `coalesce(sum(input_tokens::bigint + output_tokens), 0)::float8 AS tokens`;
    const [[totals], byFeature, byFailure] = await Promise.all([
      this.sql<Omit<UsageReportDTO, "byFeature" | "byFailure">>(
        `SELECT count(*)::int AS requests, (count(*) FILTER (WHERE status = 'error'))::int AS failures, ${tokens}, count(DISTINCT user_id)::int AS people, coalesce(avg(duration_ms), 0)::int AS "averageMs"
           FROM ai_usage_logs WHERE ${where}`,
        [days],
      ),
      this.sql<UsageReportDTO["byFeature"][number]>(
        `SELECT feature, count(*)::int AS requests, (count(*) FILTER (WHERE status = 'error'))::int AS failures, ${tokens} FROM ai_usage_logs WHERE ${where} GROUP BY feature ORDER BY requests DESC LIMIT 50`,
        [days],
      ),
      this.sql<UsageReportDTO["byFailure"][number]>(`SELECT error_kind AS "errorKind", count(*)::int AS count FROM ai_usage_logs WHERE ${where} AND status = 'error' GROUP BY error_kind ORDER BY count DESC LIMIT 20`, [days]),
    ]);
    return { ...totals, byFeature, byFailure };
  }
}
