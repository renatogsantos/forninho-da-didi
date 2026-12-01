"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { useFieldArray, useForm } from "react-hook-form";
import { catalogSchema, type Catalog } from "@/lib/catalog-schema";

type RemoteCatalog = { catalog: Catalog; sha: string };
async function api(path: string, options?: RequestInit): Promise<Record<string, unknown>> {
  const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", ...options?.headers } });
  const value: unknown = await response.json();
  if (!response.ok) throw new Error(typeof value === "object" && value !== null && "error" in value && typeof value.error === "string" ? value.error : "Não foi possível concluir.");
  return value as Record<string, unknown>;
}
export default function AdminPanel({ authenticated }: { authenticated: boolean }) {
  const [loggedIn, setLoggedIn] = useState(authenticated);
  const [remote, setRemote] = useState<RemoteCatalog | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"products" | "categories" | "settings">("products");
  const login = useForm<{ password: string }>({ defaultValues: { password: "" } });
  const editor = useForm<Catalog>({ defaultValues: { categories: [], products: [] } });
  const products = useFieldArray({ control: editor.control, name: "products", keyName: "fieldKey" });
  const categories = useFieldArray({ control: editor.control, name: "categories", keyName: "fieldKey" });
  const { reset } = editor;
  const load = useCallback(async () => {
    setBusy(true); setMessage("");
    try {
      const result = await api("/api/admin/catalog");
      const catalog = catalogSchema.parse(result.catalog);
      if (typeof result.sha !== "string") throw new Error("Revisão do catálogo ausente");
      setRemote({ catalog, sha: result.sha }); reset(catalog);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Erro ao carregar."); }
    finally { setBusy(false); }
  }, [reset]);
  useEffect(() => { if (loggedIn) void load(); }, [loggedIn, load]);
  useEffect(() => {
    if (!editor.formState.isDirty) return;
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [editor.formState.isDirty]);
  async function signIn(input: { password: string }) {
    setBusy(true); setMessage("");
    try { await api("/api/admin/session", { method: "POST", body: JSON.stringify(input) }); login.reset(); setLoggedIn(true); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Erro ao entrar."); }
    finally { setBusy(false); }
  }
  async function save(input: Catalog) {
    const parsed = catalogSchema.safeParse(input);
    if (!parsed.success) { setMessage(parsed.error.issues.map(issue => issue.path.join(".") + ": " + issue.message).join(" • ")); return; }
    if (!remote) return;
    setBusy(true); setMessage("");
    try {
      const result = await api("/api/admin/catalog", { method: "PUT", body: JSON.stringify({ catalog: parsed.data, sha: remote.sha }) });
      if (typeof result.sha !== "string") throw new Error("Confirmação incompleta.");
      setRemote({ catalog: parsed.data, sha: result.sha }); editor.reset(parsed.data);
      setMessage("Salvo no GitHub. O catálogo público lê a atualização na próxima visita; imagens novas aguardam a publicação automática.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Erro ao salvar."); }
    finally { setBusy(false); }
  }
  return <main className="admin-shell">
    <header className="admin-header"><div><span className="eyebrow">ÁREA DA DIDI</span><h1>Seu forninho, <em>do seu jeito.</em></h1></div><Link href="/">← Ver cardápio</Link></header>
    {!loggedIn ? <section className="login-card"><h2>Bem-vinda ao painel.</h2><p>Entre para cuidar dos sabores e das informações da loja.</p><form onSubmit={login.handleSubmit(signIn)} className="checkout-form"><label>Senha administrativa<input type="password" autoComplete="current-password" {...login.register("password", { required: true, maxLength: 200 })} required /></label><Button type="submit" className="primary-link" isDisabled={busy}>{busy ? "Entrando…" : "Entrar no painel ↗"}</Button></form></section> : <>
      <div className="admin-toolbar"><div className="category-tabs"><Button className={tab === "products" ? "category active" : "category"} onPress={() => setTab("products")}>Produtos</Button><Button className={tab === "categories" ? "category active" : "category"} onPress={() => setTab("categories")}>Categorias</Button><Button className={tab === "settings" ? "category active" : "category"} onPress={() => setTab("settings")}>Loja</Button></div><Button onPress={async () => { try { await api("/api/admin/session", { method: "DELETE" }); setLoggedIn(false); setRemote(null); editor.reset(); setMessage(""); } catch { setMessage("Não foi possível sair. Tente novamente."); } }}>Sair</Button></div>
      {!remote ? <div className="empty-state"><p>{busy ? "Carregando seu catálogo…" : "O catálogo ainda não pôde ser carregado."}</p><Button onPress={() => void load()} isDisabled={busy}>Tentar carregar</Button></div> : <form onSubmit={editor.handleSubmit(save)} className="admin-editor">
        <div className="admin-save"><p>{editor.formState.isDirty ? "Há alterações para salvar." : "Catálogo sincronizado."}</p><Button type="submit" className="primary-link" isDisabled={busy || !editor.formState.isDirty}>{busy ? "Salvando…" : "Salvar no GitHub ↗"}</Button></div>
        <p className="price-note">Este catálogo é público. Não inclua senhas, dados de clientes ou informações pessoais. Pedidos ficam no WhatsApp.</p>
        {tab === "products" && <><div className="section-heading"><h2>Os sabores da casa</h2><Button onPress={() => products.append({ id: "novo-" + crypto.randomUUID().slice(0, 8), name: "Novo sabor", description: "", categoryId: editor.getValues("categories.0.id"), weight: "", priceCents: null, image: "/images/logo.jpeg", featured: false, available: false })}>+ Novo produto</Button></div><div className="admin-product-grid">{products.fields.map((product, index) => <fieldset key={product.fieldKey} className="editor-card"><legend>Produto {index + 1}</legend><label>Nome<input {...editor.register(`products.${index}.name`)} maxLength={100} /></label><label>Identificador<input {...editor.register(`products.${index}.id`)} /></label><label>Descrição<textarea {...editor.register(`products.${index}.description`)} rows={3} maxLength={400} /></label><div className="field-pair"><label>Categoria<select {...editor.register(`products.${index}.categoryId`)}>{editor.getValues("categories").map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Peso<input {...editor.register(`products.${index}.weight`)} placeholder="250 g" /></label></div><label>Preço em centavos (vazio = sob consulta)<input type="number" min={0} step={1} {...editor.register(`products.${index}.priceCents`, { setValueAs: value => value === "" ? null : Number(value) })} /></label><label>Imagem do produto<input {...editor.register(`products.${index}.image`)} placeholder="/images/nome.jpeg" /></label><p className="muted">Adicione a imagem em public/images pelo GitHub e informe o caminho acima.</p><div className="field-pair"><label className="checkbox-label"><input type="checkbox" {...editor.register(`products.${index}.available`)} />Disponível</label><label className="checkbox-label"><input type="checkbox" {...editor.register(`products.${index}.featured`)} />Destaque</label></div><Button className="danger-button" onPress={() => products.remove(index)}>Remover do catálogo</Button></fieldset>)}</div></>}
        {tab === "categories" && <><div className="section-heading"><h2>Organize o cardápio</h2><Button onPress={() => categories.append({ id: "categoria-" + crypto.randomUUID().slice(0, 8), name: "Nova categoria" })}>+ Nova categoria</Button></div>{categories.fields.map((category, index) => <fieldset key={category.fieldKey} className="editor-card category-editor"><legend>Categoria {index + 1}</legend><label>Nome<input {...editor.register(`categories.${index}.name`)} /></label><label>Identificador<input {...editor.register(`categories.${index}.id`)} /></label><Button className="danger-button" onPress={() => categories.remove(index)}>Remover categoria</Button></fieldset>)}<p className="muted">Antes de remover ou mudar um identificador, mova os produtos para outra categoria. O salvamento valida esses vínculos.</p></>}
        {tab === "settings" && <fieldset className="editor-card settings-editor"><legend>Informações da loja</legend><label>Nome<input {...editor.register("settings.name")} /></label><label>Frase de apresentação<input {...editor.register("settings.tagline")} /></label><label>Faixa de aviso<input {...editor.register("settings.announcement")} /></label><label>WhatsApp (55 + DDD + número)<input {...editor.register("settings.whatsapp")} placeholder="5511999999999" /></label><label>Instagram (sem @)<input {...editor.register("settings.instagram")} /></label><label>Localização pública<input {...editor.register("settings.location")} /></label><label>Horários<input {...editor.register("settings.hours")} /></label><label className="checkbox-label"><input type="checkbox" {...editor.register("settings.acceptingOrders")} />Aceitar encomendas</label><label className="checkbox-label"><input type="checkbox" {...editor.register("settings.deliveryEnabled")} />Oferecer entrega</label><label className="checkbox-label"><input type="checkbox" {...editor.register("settings.pickupEnabled")} />Oferecer retirada</label></fieldset>}
      </form>}
    </>}
    {message && <div className="admin-message" role="status">{message}</div>}
  </main>;
}
