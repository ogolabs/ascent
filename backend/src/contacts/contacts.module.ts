import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthModule } from "../auth/auth.module";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { User, UserSchema } from "../auth/schemas/user.schema";
import {
  IndexedTransaction,
  IndexedTransactionSchema,
} from "../indexer/schemas/transaction.schema";
import { ContactsController } from "./contacts.controller";
import { ContactsService } from "./contacts.service";
import {
  SavedContact,
  SavedContactSchema,
} from "./schemas/saved-contact.schema";

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: IndexedTransaction.name, schema: IndexedTransactionSchema },
      { name: SavedContact.name, schema: SavedContactSchema },
    ]),
  ],
  controllers: [ContactsController],
  providers: [ContactsService, OpenfortAuthGuard],
  exports: [ContactsService],
})
export class ContactsModule {}
