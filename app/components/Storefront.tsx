"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { useForm } from "react-hook-form";
import { type Catalog, money } from "@/lib/catalog-schema";
import { useCart } from "@/lib/cart-store";
import { checkoutSchema, type Checkout, orderLink, resolveCart } from "@/lib/order";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Storefront({ catalog }: { catalog: Catalog }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [bagOpen, setBagOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const { items, add, setQuantity, clear } = useCart();
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm<Checkout>({
    defaultValues: { name: "", fulfillment: catalog.settings.pickupEnabled ? "pickup" : "delivery", address: "", notes: "" }
  });
  useEffect(() => { void useCart.persist.rehydrate(); }, []);
  useEffect(() => {
    const element = dialog.current;
    if (bagOpen && !element?.open) { element?.showModal(); closeButton.current?.focus(); }
    else if (!bagOpen && element?.open) element.close();
  }, [bagOpen]);
  const lines = resolveCart(catalog, items);
  const count = lines.reduce((value, line) => value + line.quantity, 0);
  const total = lines.reduce((value, line) => value + (line.product.priceCents ?? 0) * line.quantity, 0);
  const unknownPrices = lines.some(line => line.product.priceCents === null);
  const products = catalog.products.filter(product =>
    (category === "all" || product.categoryId === category) &&
    normalize(product.name + " " + product.description).includes(normalize(query)));
  function checkout(input: Checkout) {
    setError("");
    const parsed = checkoutSchema.safeParse(input);
    if (!parsed.success) {
      parsed.error.issues.forEach(issue => setFieldError(issue.path[0] as keyof Checkout, { message: issue.message }));
      return;
    }
    try { window.location.assign(orderLink(catalog, items, parsed.data)); }
    catch (error) { setError(error instanceof Error ? error.message : "Não foi possível abrir o WhatsApp."); }
  }
  return <>
    <a className="skip-link" href="#cardapio">Ir para o cardápio</a>
    <div className="announcement"><span aria-hidden="true">✦</span> {catalog.settings.announcement}</div>
    <header className="site-header shell">
      <Link className="wordmark" href="/" aria-label="Forninho da Didi, início"><Image src="/images/logo.jpeg" alt="" width={64} height={64} priority /><span>Forninho da <strong>Didi<span>®</span></strong></span></Link>
      <nav aria-label="Menu principal"><a href="#cardapio">Cardápio</a><a href="#como-pedir">Como pedir</a><a href="#sobre">Nosso forninho</a></nav>
      <Button className="bag-button" onPress={() => setBagOpen(true)} aria-label={"Abrir sacola, " + count + " itens"}><span aria-hidden="true">♧</span> Sacola <span className="bag-count">{count}</span></Button>
    </header>
    <main>
      <section className="hero shell">
        <div className="hero-copy"><span className="eyebrow"><span className="tiny-line" /> FEITO COM CARINHO. DE VERDADE.</span><h1>Tem carinho.<br />Tem recheio.<br /><em>Tem Didi.</em></h1><p>{catalog.settings.tagline} Escolha sua empada e deixe o resto com o nosso forninho.</p><a className="primary-link" href="#cardapio">Quero escolher a minha <span aria-hidden="true">↗</span></a><div className="hero-footnote"><span className="handdrawn" aria-hidden="true">♡</span><span>Da nossa cozinha<br /><strong>para o seu momento.</strong></span></div></div>
        <div className="hero-art"><div className="hero-ring" /><div className="hero-stamp">RECHEIO<br /><strong>generoso</strong><span aria-hidden="true">✦</span></div><Image className="hero-image" src="/images/combo-camarao.jpeg" alt="Arte original do Forninho da Didi com empada de camarão e refrigerante; valores antigos da arte sujeitos a confirmação" width={760} height={757} priority /><div className="floating-note"><span aria-hidden="true">↳</span> Difícil é escolher uma só.</div></div>
      </section>
      <div className="ticker" aria-hidden="true"><span>MASSA DOURADINHA</span><b>✦</b><span>RECHEIO GENEROSO</span><b>✦</b><span>FEITO COM CARINHO</span><b>✦</b><span>DO FORNINHO PRA VOCÊ</span><b>✦</b></div>
      <section className="menu-section shell" id="cardapio">
        <div className="section-heading"><div><span className="eyebrow">ESCOLHA SEU MOMENTO GOSTOSO</span><h2>O que sai do <em>forninho?</em></h2></div><p>Do salgado ao docinho.<br />Sempre cabe mais um carinho.</p></div>
        <div className="menu-tools"><div className="category-tabs" role="group" aria-label="Categorias"><Button className={category === "all" ? "category active" : "category"} onPress={() => setCategory("all")}>Tudo do forninho</Button>{catalog.categories.map(item => <Button key={item.id} className={category === item.id ? "category active" : "category"} onPress={() => setCategory(item.id)}>{item.name}</Button>)}</div><label className="search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Buscar no cardápio" placeholder="Qual sabor você procura?" /></label></div>
        <p className="price-note">Preços atuais sob consulta. Os valores impressos nas artes são de referência e precisam de confirmação.</p>
        {!catalog.settings.acceptingOrders && <p className="inline-banner">As encomendas estão pausadas por enquanto. Você pode conhecer nosso cardápio.</p>}
        <div className="products-grid">{products.map(product => <article className="product-card" key={product.id}>
          <div className="product-photo"><Image src={product.image} alt={"Arte original: " + product.name} width={760} height={760} />{product.featured && <span className="product-badge">PARA SE APAIXONAR</span>}{!product.available && <span className="unavailable">Indisponível no momento</span>}</div>
          <div className="product-body"><div className="product-category">{catalog.categories.find(item => item.id === product.categoryId)?.name}{product.weight && <span>{product.weight}</span>}</div><h3>{product.name}</h3><p>{product.description}</p><div className="product-bottom"><strong>{product.priceCents === null ? "Valor sob consulta" : money(product.priceCents)}</strong><Button className="add-button" isDisabled={!product.available || !catalog.settings.acceptingOrders} aria-label={"Adicionar " + product.name} onPress={() => { add(product.id); setNotice(product.name + " adicionada à sacola"); }}>Adicionar <span aria-hidden="true">+</span></Button></div></div>
        </article>)}</div>
        {products.length === 0 && <div className="empty-state"><h3>Esse sabor ainda não apareceu.</h3><p>Tente outra busca ou veja todos os sabores.</p><Button onPress={() => { setQuery(""); setCategory("all"); }}>Ver todo o cardápio</Button></div>}
      </section>
      <section className="how-section" id="como-pedir"><div className="shell"><span className="eyebrow">DO JEITINHO MAIS SIMPLES</span><h2>Sua próxima pausa <em>começa aqui.</em></h2><div className="steps"><article><span>01</span><h3>Encontre seu favorito</h3><p>Salgado, doce ou um combo para completar. Escolha sem pressa.</p></article><article><span>02</span><h3>Monte sua sacola</h3><p>Selecione as quantidades e conte como prefere receber.</p></article><article><span>03</span><h3>Combine com a Didi</h3><p>Continue no WhatsApp para confirmar valores, disponibilidade e entrega.</p></article></div></div></section>
      <section className="about shell" id="sobre"><div className="about-mark"><Image src="/images/logo.jpeg" width={280} height={280} alt="Logo original do Forninho da Didi" /></div><div><span className="eyebrow">NOSSO INGREDIENTE ESPECIAL</span><h2>Comida que abraça.<br /><em>Carinho que alimenta.</em></h2><p>Tem coisa que transforma uma pausa: uma massa douradinha, um recheio caprichado e aquele sabor que dá vontade de repetir. É esse o nosso convite.</p><a className="text-link" href="#cardapio">Conheça os sabores <span aria-hidden="true">↗</span></a></div></section>
    </main>
    <footer className="site-footer shell"><div><strong>Forninho da <em>Didi.</em></strong><p>Um momento gostoso muda o dia.</p>{catalog.settings.location && <p>{catalog.settings.location}</p>}{catalog.settings.hours && <p>{catalog.settings.hours}</p>}</div><div className="footer-links">{catalog.settings.instagram && <a href={"https://instagram.com/" + catalog.settings.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}<Link href="/privacidade">Privacidade</Link><Link href="/admin">Área da Didi</Link><small>© {new Date().getFullYear()} Forninho da Didi</small></div></footer>
    <div className="live-notice" role="status" aria-live="polite">{notice && <><span>{notice}</span><button onClick={() => { setBagOpen(true); setNotice(""); }}>Ver sacola ↗</button><button onClick={() => setNotice("")} aria-label="Fechar aviso">×</button></>}</div>
    <dialog ref={dialog} className="bag-dialog" onCancel={() => setBagOpen(false)} onClose={() => setBagOpen(false)} aria-labelledby="bag-title">
      <div className="bag-heading"><div><span className="eyebrow">JÁ DEU ÁGUA NA BOCA?</span><h2 id="bag-title">Sua sacola <em>da Didi.</em></h2></div><Button ref={closeButton} onPress={() => setBagOpen(false)} aria-label="Fechar sacola" className="close-button">×</Button></div>
      {!lines.length ? <div className="empty-state"><span className="empty-heart" aria-hidden="true">♡</span><h3>Tem espaço para um carinho.</h3><p>Adicione seus favoritos para começar.</p><Button className="primary-link" onPress={() => setBagOpen(false)}>Escolher sabores</Button></div> : <>
        <div className="bag-lines">{lines.map(({ product, quantity }) => <div className="bag-line" key={product.id}><Image src={product.image} alt="" width={66} height={66} /><div><strong>{product.name}</strong><p>{product.priceCents === null ? "Valor a confirmar" : money(product.priceCents * quantity)}</p><div className="quantity"><Button onPress={() => setQuantity(product.id, quantity - 1)} aria-label={"Diminuir " + product.name}>−</Button><span aria-label="Quantidade">{quantity}</span><Button onPress={() => setQuantity(product.id, quantity + 1)} isDisabled={quantity >= 99} aria-label={"Aumentar " + product.name}>+</Button></div></div><Button className="remove-button" onPress={() => setQuantity(product.id, 0)} aria-label={"Remover " + product.name}>×</Button></div>)}</div>
        <div className="bag-total"><span>{unknownPrices ? "Valores a confirmar" : "Subtotal dos produtos"}</span><strong>{unknownPrices ? "Sob consulta" : money(total)}</strong></div><p className="muted">Taxa, prazo e disponibilidade serão combinados no WhatsApp.</p>
        <form onSubmit={handleSubmit(checkout)} className="checkout-form" noValidate><label>Como podemos te chamar?<input {...register("name")} maxLength={80} autoComplete="name" aria-invalid={Boolean(errors.name)} /></label>{errors.name && <p role="alert" className="field-error">{errors.name.message}</p>}<label>Como prefere receber?<select {...register("fulfillment")}>{catalog.settings.pickupEnabled && <option value="pickup">Retirada — combinar com a loja</option>}{catalog.settings.deliveryEnabled && <option value="delivery">Entrega — consultar região e taxa</option>}</select></label><label>Endereço para entrega <span className="muted">(se escolher entrega)</span><textarea {...register("address")} maxLength={300} autoComplete="street-address" rows={2} /></label>{errors.address && <p role="alert" className="field-error">{errors.address.message}</p>}<label>Algum recadinho? <span className="muted">(opcional)</span><textarea {...register("notes")} maxLength={500} rows={2} placeholder="Dúvidas, preferências ou informações para combinar." /></label>{error && <p role="alert" className="inline-banner">{error}</p>}{!catalog.settings.whatsapp && <p className="inline-banner">O canal de WhatsApp da loja ainda precisa ser configurado.</p>}<Button className="whatsapp-button" type="submit" isDisabled={!catalog.settings.whatsapp || !catalog.settings.acceptingOrders || (!catalog.settings.pickupEnabled && !catalog.settings.deliveryEnabled)}>Combinar no WhatsApp ↗</Button><p className="privacy-note">Você revisa a mensagem antes de enviar. A encomenda só é confirmada pela loja. <Link href="/privacidade">Privacidade</Link></p><button type="button" className="text-link clear-bag" onClick={clear}>Esvaziar sacola</button></form>
      </>}
    </dialog>
  </>;
}
