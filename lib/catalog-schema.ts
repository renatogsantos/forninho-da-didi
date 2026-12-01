import { z } from "zod";

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const image = z.string().regex(/^\/images\/[a-zA-Z0-9/_.-]+\.(?:jpg|jpeg|png|webp|svg)$/).refine(value => !value.includes(".."), "Caminho de imagem inválido");
export const catalogSchema = z.object({
  settings: z.object({
    name: z.string().min(1).max(80),
    tagline: z.string().min(1).max(160),
    whatsapp: z.string().regex(/^(?:55\d{10,11})?$/, "Use 55 + DDD + número ou deixe vazio"),
    instagram: z.string().regex(/^[a-zA-Z0-9_.]{0,30}$/),
    location: z.string().max(160),
    hours: z.string().max(160),
    announcement: z.string().max(180),
    acceptingOrders: z.boolean(),
    deliveryEnabled: z.boolean(),
    pickupEnabled: z.boolean()
  }).strict(),
  categories: z.array(z.object({ id, name: z.string().min(1).max(60) }).strict()).min(1).max(30),
  products: z.array(z.object({
    id, name: z.string().min(1).max(100),
    description: z.string().max(400),
    categoryId: id,
    weight: z.string().max(30),
    priceCents: z.number().int().min(0).max(10000000).nullable(),
    image,
    featured: z.boolean(),
    available: z.boolean()
  }).strict()).max(150)
}).strict().superRefine((catalog, ctx) => {
  const categories = new Set(catalog.categories.map(item => item.id));
  if (categories.size !== catalog.categories.length)
    ctx.addIssue({ code: "custom", message: "IDs de categoria duplicados", path: ["categories"] });
  if (new Set(catalog.products.map(item => item.id)).size !== catalog.products.length)
    ctx.addIssue({ code: "custom", message: "IDs de produto duplicados", path: ["products"] });
  catalog.products.forEach((product, index) => {
    if (!categories.has(product.categoryId))
      ctx.addIssue({ code: "custom", message: "Categoria não existe", path: ["products", index, "categoryId"] });
  });
});
export type Catalog = z.infer<typeof catalogSchema>;
export type Product = Catalog["products"][number];
export const money = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
