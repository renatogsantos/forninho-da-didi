import { z } from "zod";
import { type Catalog, money } from "@/lib/catalog-schema";

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Conte seu nome").max(80),
  fulfillment: z.enum(["pickup", "delivery"]),
  address: z.string().trim().max(300),
  notes: z.string().trim().max(500)
}).superRefine((data, ctx) => {
  if (data.fulfillment === "delivery" && data.address.length < 10)
    ctx.addIssue({ code: "custom", path: ["address"], message: "Informe o endereço completo" });
});
export type Checkout = z.infer<typeof checkoutSchema>;
export type CartItem = { productId: string; quantity: number };

export function resolveCart(catalog: Catalog, items: CartItem[]) {
  return items.flatMap(item => {
    const product = catalog.products.find(product => product.id === item.productId && product.available);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) return [];
    return [{ product, quantity: item.quantity }];
  });
}

export function orderLink(catalog: Catalog, items: CartItem[], input: Checkout) {
  const checkout = checkoutSchema.parse(input);
  if (!catalog.settings.acceptingOrders) throw new Error("Encomendas pausadas no momento");
  if (!/^55\d{10,11}$/.test(catalog.settings.whatsapp)) throw new Error("O WhatsApp da loja ainda não foi configurado.");
  if (checkout.fulfillment === "delivery" && !catalog.settings.deliveryEnabled) throw new Error("Entrega indisponível");
  if (checkout.fulfillment === "pickup" && !catalog.settings.pickupEnabled) throw new Error("Retirada indisponível");
  const lines = resolveCart(catalog, items);
  if (!lines.length) throw new Error("Sua sacola está vazia.");
  const allPriced = lines.every(line => line.product.priceCents !== null);
  const total = lines.reduce((value, line) => value + (line.product.priceCents ?? 0) * line.quantity, 0);
  const message = [
    "Olá, Forninho da Didi! Quero combinar uma encomenda 🧡",
    "", "Nome: " + checkout.name, "",
    ...lines.map(line => line.quantity + "× " + line.product.name + (line.product.weight ? " (" + line.product.weight + ")" : "") + " — " + (line.product.priceCents === null ? "valor a confirmar" : money(line.product.priceCents * line.quantity))),
    "", allPriced ? "Subtotal dos produtos: " + money(total) : "Valores dos produtos a confirmar com a loja.",
    checkout.fulfillment === "pickup" ? "Modalidade: retirada" : "Modalidade: entrega\nEndereço: " + checkout.address,
    checkout.notes ? "Observações: " + checkout.notes : "",
    "", "Por favor, confirme disponibilidade, prazo, valor final e eventual taxa de entrega."
  ].filter(Boolean).join("\n");
  return "https://wa.me/" + catalog.settings.whatsapp + "?text=" + encodeURIComponent(message);
}
