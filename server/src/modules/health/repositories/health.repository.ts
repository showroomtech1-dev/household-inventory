import { AppDataSource } from "../../../infrastructure/database/dataSource";

export class HealthRepository {
  static Instance = new HealthRepository();
  private constructor() {}
  async databaseOk(): Promise<boolean> {
    try {
      await AppDataSource.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }
}
