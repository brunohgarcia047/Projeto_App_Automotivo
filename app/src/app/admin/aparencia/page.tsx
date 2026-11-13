import { restaurarAparencia, salvarAparencia } from "@/actions/admin";
import { obterConfig } from "@/lib/db";
import { FONTES, TEMAS_PRONTOS, type ChaveConfig } from "@/lib/config";
import { Aviso, Botao, Campo, Cartao, Logo, Subtitulo, Titulo, classeInput } from "@/components/ui";

const CORES: [ChaveConfig, string][] = [
  ["cor_fundo", "Fundo da página"],
  ["cor_superficie", "Cartões"],
  ["cor_superficie_2", "Cartões internos / campos"],
  ["cor_borda", "Bordas"],
  ["cor_texto", "Texto"],
  ["cor_texto_suave", "Texto secundário"],
  ["cor_primaria", "Cor principal (botões, destaques)"],
  ["cor_primaria_escura", "Cor principal ao passar o mouse"],
  ["cor_primaria_texto", "Texto sobre a cor principal"],
  ["cor_destaque", "Cor de sucesso (verde)"],
  ["cor_destaque_2", "Cor secundária (azul)"],
];

export default async function AparenciaPage(props: PageProps<"/admin/aparencia">) {
  const sp = await props.searchParams;
  const cfg = obterConfig();
  return (
    <>
      <Titulo sub="Cores, fontes, logo e banners editáveis sem mexer no código. Ponto de partida: fundo escuro com amarelo de destaque, inspirado no capacete do Senna (amarelo, verde e azul), sem copiar o desenho.">
        Aparência
      </Titulo>
      {sp.salvo && <Aviso tipo="sucesso">Aparência salva. Recarregue qualquer tela para ver.</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <form action={salvarAparencia} className="space-y-6">
            <Cartao>
              <Subtitulo>Identidade</Subtitulo>
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo rotulo="Nome do app (logo)" ajuda="Nome ainda não definido na spec."><input name="nome_app" defaultValue={cfg.nome_app} className={classeInput} /></Campo>
                <Campo rotulo="Slogan"><input name="slogan" defaultValue={cfg.slogan} className={classeInput} /></Campo>
                <Campo rotulo="Fonte">
                  <select name="fonte" defaultValue={cfg.fonte} className={classeInput}>
                    {Object.entries(FONTES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Tema pronto" ajuda="Escolher um tema substitui as cores abaixo.">
                  <select name="tema_pronto" defaultValue="" className={classeInput}>
                    <option value="">Manter cores abaixo</option>
                    {Object.entries(TEMAS_PRONTOS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
                  </select>
                </Campo>
              </div>
            </Cartao>
            <Cartao>
              <Subtitulo>Banner da Home</Subtitulo>
              <div className="grid gap-3">
                <Campo rotulo="Título"><input name="banner_titulo" defaultValue={cfg.banner_titulo} className={classeInput} /></Campo>
                <Campo rotulo="Texto"><input name="banner_texto" defaultValue={cfg.banner_texto} className={classeInput} /></Campo>
              </div>
            </Cartao>
            <Cartao>
              <Subtitulo>Cores</Subtitulo>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {CORES.map(([k, r]) => (
                  <Campo key={k} rotulo={r}>
                    <div className="flex items-center gap-2">
                      <input type="color" name={k} defaultValue={cfg[k]} className="h-9 w-12 rounded border border-borda bg-superficie-2" />
                      <span className="font-mono text-xs text-texto-suave">{cfg[k]}</span>
                    </div>
                  </Campo>
                ))}
              </div>
            </Cartao>
            <div className="flex gap-2">
              <Botao>Salvar aparência</Botao>
            </div>
          </form>
          <form action={restaurarAparencia}>
            <Botao variante="secundario">Restaurar padrão</Botao>
          </form>
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Pré-visualização</Subtitulo>
            <div className="rounded-lg border border-borda bg-fundo p-4">
              <Logo nome={cfg.nome_app} tamanho="lg" />
              <p className="mt-2 text-sm text-texto">{cfg.slogan}</p>
              <div className="mt-3 flex gap-2">
                <span className="rounded-lg bg-primaria px-3 py-1.5 text-xs font-bold text-primaria-texto">Botão principal</span>
                <span className="rounded-lg border border-borda bg-superficie px-3 py-1.5 text-xs text-texto">Secundário</span>
                <span className="rounded-lg bg-destaque px-3 py-1.5 text-xs font-bold text-white">Sucesso</span>
              </div>
              <div className="mt-3 rounded-lg border border-borda bg-superficie p-3 text-xs text-texto-suave">Cartão com texto secundário e <span className="text-primaria">link</span>.</div>
            </div>
            <p className="mt-2 text-xs text-texto-suave">Logomarca: fonte itálica com sensação de velocidade e faixa amarelo-verde-azul. Upload de imagem entra na próxima versão.</p>
          </Cartao>
        </div>
      </div>
    </>
  );
}
