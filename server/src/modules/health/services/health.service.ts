import { HealthRepository } from "../repositories/health.repository";

export class HealthService {
  static Instance = new HealthService();
  private constructor(private readonly health = HealthRepository.Instance) {}
  async check() {
    return { ok: true, database: { ok: await this.health.databaseOk() }, uptimeSeconds: Math.round(process.uptime()) };
  }
}
