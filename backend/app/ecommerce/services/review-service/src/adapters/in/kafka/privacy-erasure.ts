import { erasedId, privacyErasureConsumer, type Database, type ErasureTarget, type Tx } from "@ecommerce/platform";
import { sql } from "drizzle-orm";
import { outbox, processedEvents } from "../../out/persistence/schema.js";

export const erasureTarget: ErasureTarget = {
  processor: "review-service",
  async erase(tx: Tx, subjectId: string): Promise<string | null> {
    const anon = erasedId(subjectId);
    await tx.execute(sql`UPDATE review_service.reviews SET author_name = 'Former customer', customer_id = ${anon}
      WHERE customer_id = ${subjectId}`);
    await tx.execute(sql`DELETE FROM review_service.helpful_votes WHERE user_id = ${subjectId}`);
    await tx.execute(sql`UPDATE review_service.purchases SET customer_id = ${anon} WHERE customer_id = ${subjectId}`);
    await tx.execute(sql`UPDATE review_service.questions SET author_name = 'Former customer', customer_id = ${anon}
      WHERE customer_id = ${subjectId}`);
    await tx.execute(sql`UPDATE review_service.answers SET author_name = 'Former customer', author_id = ${anon}
      WHERE author_id = ${subjectId} AND role = 'CUSTOMER'`);
    return null;
  },
};

export function erasureConsumer(db: Database, brokers: string[], clientId: string) {
  return privacyErasureConsumer({
    db,
    tables: { outbox, processedEvents },
    source: "review-service",
    target: erasureTarget,
    brokers,
    clientId,
  });
}
