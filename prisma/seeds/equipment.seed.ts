import type { PrismaClient } from '../../src/generated/prisma/client';
import { EQUIPMENT_MODELS, PROPERTIES } from './equipment/parse';

/**
 * Propriétés d'équipement et catalogue d'armes et d'armures du MJ.
 *
 * Les propriétés n'ont pas de nom unique en base : on cherche sans casse,
 * comme la route qui en crée. Leur description suit le seed.
 *
 * Les modèles ne sont que créés : le MJ les modifie ensuite dans l'appli
 * (page Catalogue), un nouveau passage ne revient pas sur ses changements.
 */
const seed = async (prisma: PrismaClient) => {
  const ids = new Map<string, string>();
  for (const { name, description } of PROPERTIES()) {
    const existing = await prisma.property.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
    const property = existing
      ? description && existing.description !== description
        ? await prisma.property.update({
            where: { id: existing.id },
            data: { description },
          })
        : existing
      : await prisma.property.create({ data: { name, description } });
    ids.set(name.toLowerCase(), property.id);
  }

  for (const model of EQUIPMENT_MODELS()) {
    const properties = model.properties.map((name) => {
      const id = ids.get(name.toLowerCase());
      if (!id)
        throw new Error(`Propriété inconnue : « ${name} » (${model.name})`);
      return { id };
    });
    await prisma.equipmentModel.upsert({
      where: {
        kind_category_name: {
          kind: model.kind,
          category: model.category,
          name: model.name,
        },
      },
      create: {
        kind: model.kind,
        category: model.category,
        name: model.name,
        data: model.data,
        properties: { connect: properties },
      },
      update: {},
    });
  }
};

export default seed;
