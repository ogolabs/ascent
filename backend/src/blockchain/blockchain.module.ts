import { Global, Module } from "@nestjs/common";
import { ElectroneumService } from "./electroneum.service";

@Global()
@Module({
  providers: [ElectroneumService],
  exports: [ElectroneumService],
})
export class BlockchainModule {}
