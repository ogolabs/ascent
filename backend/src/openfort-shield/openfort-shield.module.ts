import { Module } from "@nestjs/common";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { OpenfortShieldController } from "./openfort-shield.controller";

@Module({
  controllers: [OpenfortShieldController],
  providers: [OpenfortAuthGuard],
})
export class OpenfortShieldModule {}
