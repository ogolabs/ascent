import { Module } from "@nestjs/common";
import { PriceOracleController } from "./price-oracle.controller";
import { PriceOracleService } from "./price-oracle.service";

@Module({
  controllers: [PriceOracleController],
  providers: [PriceOracleService],
  exports: [PriceOracleService],
})
export class PriceOracleModule {}
