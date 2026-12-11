import { prisma } from "@project/db";
import type { Language } from "../schemas/language";

export function setLanguage(userId: string, language: Language) {
  return prisma.user.update({ where: { id: userId }, data: { language }, select: { language: true } });
}
