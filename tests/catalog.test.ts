import { test } from "node:test";
import assert from "node:assert/strict";
import raw from "@/content/catalog.json";
import { catalogSchema, money } from "@/lib/catalog-schema";
import { checkoutSchema, orderLink, resolveCart } from "@/lib/order";

const catalog = catalogSchema.parse(raw);
const checkout = { name: "Cliente Teste", fulfillment: "pickup" as const, address: "", notes: "Sem envio real" };
test("catálogo inicial é válido e não inventa valores ou telefone", () => {
  assert.equal(catalog.settings.whatsapp, "");
  assert(catalog.products.every(product => product.priceCents === null));
});
test("moeda brasileira usa centavos", () => assert.match(money(1250), /12,50/));
test("impede categorias órfãs", () => {
  const invalid = structuredClone(catalog); invalid.products[0].categoryId = "nao-existe";
  assert.equal(catalogSchema.safeParse(invalid).success, false);
});
test("impede identificadores duplicados", () => {
  const invalid = structuredClone(catalog); invalid.products.push(invalid.products[0]);
  assert.equal(catalogSchema.safeParse(invalid).success, false);
});
test("impede URL externa e travessia nas imagens", () => {
  for (const image of ["https://evil.example/x.png", "/images/../secret.png", "/images/x.html", "/images/x.svg?script"]) {
    const invalid = structuredClone(catalog); invalid.products[0].image = image;
    assert.equal(catalogSchema.safeParse(invalid).success, false);
  }
});
test("impede valores negativos e fracionários", () => {
  for (const price of [-1, 1.5]) {
    const invalid = structuredClone(catalog); invalid.products[0].priceCents = price;
    assert.equal(catalogSchema.safeParse(invalid).success, false);
  }
});
test("não permite dados extras em catálogo público", () => assert.equal(catalogSchema.safeParse({ ...raw, customers: ["private"] }).success, false));
test("entrega exige endereço e retirada não exige", () => {
  assert.equal(checkoutSchema.safeParse({ ...checkout, fulfillment: "delivery" }).success, false);
  assert.equal(checkoutSchema.safeParse(checkout).success, true);
});
test("sacola descarta produtos desconhecidos e quantidades inválidas", () => {
  assert.equal(resolveCart(catalog, [{ productId: "missing", quantity: 1 }, { productId: "carne-seca", quantity: 100 }, { productId: "carne-seca", quantity: -1 }, { productId: "carne-seca", quantity: 1.5 }]).length, 0);
});
test("não envia pedido sem WhatsApp configurado", () => assert.throws(() => orderLink(catalog, [{ productId: "carne-seca", quantity: 1 }], checkout), /configurado/));
test("mensagem codificada inclui itens e confirmação, sem inventar total", () => {
  const ready = structuredClone(catalog); ready.settings.whatsapp = "5511999999999";
  const link = new URL(orderLink(ready, [{ productId: "carne-seca", quantity: 2 }], checkout));
  assert.equal(link.origin, "https://wa.me");
  assert.match(link.searchParams.get("text")!, /2× Empada de carne seca/);
  assert.match(link.searchParams.get("text")!, /Valores dos produtos a confirmar/);
  assert(!link.searchParams.get("text")!.includes("Subtotal"));
});
test("calcula subtotal com preços confirmados", () => {
  const ready = structuredClone(catalog); ready.settings.whatsapp = "5511999999999"; ready.products[0].priceCents = 1250;
  const message = new URL(orderLink(ready, [{ productId: "carne-seca", quantity: 2 }], checkout)).searchParams.get("text");
  assert.match(message!, /25,00/);
});
test("bloqueia pedido vazio, produtos indisponíveis e loja pausada", () => {
  const ready = structuredClone(catalog); ready.settings.whatsapp = "5511999999999";
  assert.throws(() => orderLink(ready, [], checkout), /vazia/);
  ready.products[0].available = false;
  assert.throws(() => orderLink(ready, [{ productId: "carne-seca", quantity: 1 }], checkout), /vazia/);
  ready.settings.acceptingOrders = false;
  assert.throws(() => orderLink(ready, [], checkout), /pausadas/);
});
test("respeita modalidades desabilitadas", () => {
  const ready = structuredClone(catalog); ready.settings.whatsapp = "5511999999999"; ready.settings.pickupEnabled = false;
  assert.throws(() => orderLink(ready, [{ productId: "carne-seca", quantity: 1 }], checkout), /Retirada indisponível/);
});
