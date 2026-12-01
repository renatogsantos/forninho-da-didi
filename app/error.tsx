"use client";
import { Button } from "@heroui/react";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="simple-page"><h1>O forninho precisa de um instante.</h1><p>Não foi possível carregar a página.</p><Button onPress={reset}>Tentar novamente</Button></main>;
}
