import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthModule } from "../auth/auth.module";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { User, UserSchema } from "../auth/schemas/user.schema";
import { CacheModule } from "../cache/cache.module";
import {
  SavedContact,
  SavedContactSchema,
} from "../contacts/schemas/saved-contact.schema";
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
      { name: User.name, schema: UserSchema },
      { name: SavedContact.name, schema: SavedContactSchema },
    ]),
  ],
  controllers: [IndexerController],
  providers: [IndexerService, OpenfortAuthGuard],
  exports: [IndexerService],
})
export class IndexerModule {}
