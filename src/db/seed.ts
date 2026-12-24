import 'dotenv/config';
import { db } from './index.ts';
import { products } from './schema.ts';
import { SEED_PRODUCTS } from './seed-data.ts';

async function main() {
  for (const item of SEED_PRODUCTS) {
    await db
      .insert(products)
      .values({
        id: item.id,
        name: item.name,
        brand: item.brand,
        category: item.category,
        subtitle: item.subtitle,
        description: item.description,
        pricePaise: item.pricePaise,
        mrpPaise: item.mrpPaise,
        ratingTenths: item.ratingTenths,
        reviewCount: item.reviewCount,
        offerTag: item.offerTag,
        offersJson: JSON.stringify(item.offers),
        highlightsJson: JSON.stringify(item.highlights),
        deliveryEta: item.deliveryEta,
        warranty: item.warranty,
        stock: item.stock,
        image: item.image,
        imageAlt: item.imageAlt,
        materials: item.materials,
        finish: item.finish,
        featured: item.featured,
        specsJson: JSON.stringify(item.specs),
      })
      .onConflictDoUpdate({
        target: products.id,
        set: {
          name: item.name,
          brand: item.brand,
          category: item.category,
          subtitle: item.subtitle,
          description: item.description,
          pricePaise: item.pricePaise,
          mrpPaise: item.mrpPaise,
          ratingTenths: item.ratingTenths,
          reviewCount: item.reviewCount,
          offerTag: item.offerTag,
          offersJson: JSON.stringify(item.offers),
          highlightsJson: JSON.stringify(item.highlights),
          deliveryEta: item.deliveryEta,
          warranty: item.warranty,
          image: item.image,
          imageAlt: item.imageAlt,
          materials: item.materials,
          finish: item.finish,
          featured: item.featured,
          specsJson: JSON.stringify(item.specs),
          updatedAt: new Date(),
        },
      });
  }
  console.log(`Upserted ${SEED_PRODUCTS.length} Forma products successfully.`);
  process.exit(0);
}

main().catch((error) => {
  console.error('Product seed failed:', error);
  process.exit(1);
});
