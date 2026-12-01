import Link from "next/link";
export default function NotFound() {
  return <main className="simple-page"><span className="eyebrow">OPA, ESSE CAMINHO ESFRIOU</span><h1>Vamos voltar ao forninho?</h1><p>Não encontramos essa página.</p><Link className="primary-link" href="/">Ver o cardápio</Link></main>;
}
