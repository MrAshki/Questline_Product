import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SportDisciplinesService {
  constructor(private readonly prisma: PrismaService) {}

  findActive() {
    return this.prisma.sportDiscipline.findMany({
      where: {
        isActive: true,
        deletedAt: null
      },
      orderBy: {
        code: "asc"
      },
      select: {
        id: true,
        code: true,
        nameFa: true,
        nameEn: true
      }
    });
  }
}
