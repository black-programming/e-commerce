-- AlterEnum
ALTER TYPE "MovementType" ADD VALUE 'ORDER_DEDUCTION';
ALTER TYPE "MovementType" ADD VALUE 'ORDER_RESTORATION';

-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'PACKED';
ALTER TYPE "OrderStatus" ADD VALUE 'OUT_FOR_DELIVERY';
ALTER TYPE "OrderStatus" ADD VALUE 'RETURN_REQUESTED';
ALTER TYPE "OrderStatus" ADD VALUE 'RETURNED';

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "product_sku" VARCHAR(80);

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "cancellation_reason" VARCHAR(255),
ADD COLUMN     "coupon_code" VARCHAR(50),
ADD COLUMN     "currency" VARCHAR(10) NOT NULL DEFAULT 'INR',
ADD COLUMN     "idempotency_key" VARCHAR(100),
ADD COLUMN     "inventory_deducted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "inventory_restored" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "return_reason" VARCHAR(255),
ADD COLUMN     "return_requested_at" TIMESTAMPTZ(6),
ADD COLUMN     "shipping_method" VARCHAR(30) NOT NULL DEFAULT 'STANDARD';

-- CreateTable
CREATE TABLE "order_status_history" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "previous_status" "OrderStatus",
    "note" VARCHAR(255),
    "changed_by_id" UUID,
    "changed_by_role" VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_status_history_order_id_idx" ON "order_status_history"("order_id");

-- CreateIndex
CREATE INDEX "order_status_history_created_at_idx" ON "order_status_history"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "orders_idempotency_key_key" ON "orders"("idempotency_key");

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
