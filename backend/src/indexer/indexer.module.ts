import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthModule } from "../auth/auth.module";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { CacheModule } from "../cache/cache.module";
import { IndexerController } from "./indexer.controller";
import { IndexerService } from "./indexer.service";
import {
  IndexedTransaction,
  IndexedTransactionSchema,
} from "./schemas/transaction.schema";

@Module({
  imports: [
    AuthModule,
    CacheModule,
    MongooseModule.forFeature([
      { name: IndexedTransaction.name, schema: IndexedTransactionSchema },
    ]),
  ],
  controllers: [IndexerController],
  providers: [IndexerService, OpenfortAuthGuard],
  exports: [IndexerService],
})
export class IndexerModule {}
