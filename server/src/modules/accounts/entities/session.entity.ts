import { Column, Entity } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** One signed-in device. Refreshing rotates `tokenId`, so a stolen, already used refresh token is worthless. */
@Entity("user_sessions")
export class UserSession extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ name: "token_id", type: "uuid" })
  tokenId: string;

  /** The token just replaced: accepted for a few seconds so two tabs refreshing together both stay signed in. */
  @Column({ name: "previous_token_id", type: "uuid", nullable: true })
  previousTokenId: string | null;

  @Column({ name: "rotated_at", type: "timestamptz", default: () => "now()" })
  rotatedAt: Date;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt: Date;

  @Column({ name: "revoked_at", type: "timestamptz", nullable: true })
  revokedAt: Date | null;
}
