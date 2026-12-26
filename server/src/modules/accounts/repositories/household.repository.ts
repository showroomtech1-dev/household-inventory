import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import { Household } from "../entities/household.entity";

export class HouseholdRepository extends BaseRepository<Household> {
  static Instance = new HouseholdRepository();
  private constructor() {
    super(Household);
  }

  async createHousehold(data: { name: string; currency: string; isSample?: boolean }, tx?: Tx): Promise<{ id: string }> {
    return this.create(data, tx);
  }

  async currency(id: string, tx?: Tx): Promise<string> {
    return (await this.repo(tx).findOneOrFail({ where: { id }, select: { id: true, currency: true } })).currency;
  }

  updateHousehold(id: string, data: { name?: string; currency?: string }): Promise<void> {
    return this.update(id, data);
  }

  /** Permanently removes a sample household and everything in it. The is_sample condition makes real households untouchable. */
  async purgeSample(id: string, tx: Tx): Promise<void> {
    await this.repo(tx).delete({ id, isSample: true });
  }
}
