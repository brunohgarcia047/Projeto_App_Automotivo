import { buscarPlacaDataHora } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr } from "@/lib/orcamento";
import { TIPO_VINCULO_LABEL, TIPO_VISTORIA_FROTA_LABEL } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

// Busca por placa + data + hora: quem estava com o veículo e a pasta de documentos pronta para baixar.
export default async function BuscaPage(props: PageProps<"/frota/busca">) {
  const ctx = await exigirFrota({ modulo: "vinculos" });
  const sp = await props.searchParams;
  const placa = typeof sp.placa === "string" ? sp.placa.trim() : "";
  const data = typeof sp.data === "string" && sp.data ? sp.data : new Date().toISOString().slice(0, 10);
  const hora = typeof sp.hora === "string" && sp.hora ? sp.hora : "12:00";
  const iso = new Date(`${data}T${hora}:00`).toISOString();
  const r = placa ? buscarPlacaDataHora(ctx.frota.id, placa, iso) : undefined;

  return (
    <>
      <Titulo sub="Mostra quem estava com o veículo naquele momento e junta os documentos do veículo, do motorista ou usuário, o contrato, a procuração e as vistorias. Serve para indicar multas e apurar avarias. A indicação ao Detran é manual; o app só guarda e encontra os dados.">
        Busca por placa, data e hora
      </Titulo>
      <Cartao className="mb-6">
        <form className="grid gap-3 sm:grid-cols-4">
          <Campo rotulo="Placa"><input name="placa" defaultValue={placa} required className={classeInput} placeholder="PLK1A11" /></Campo>
          <Campo rotulo="Data"><input name="data" type="date" defaultValue={data} className={classeInput} /></Campo>
          <Campo rotulo="Hora"><input name="hora" type="time" defaultValue={hora} className={classeInput} /></Campo>
          <div className="flex items-end"><Botao className="w-full">Buscar</Botao></div>
        </form>
      </Cartao>

      {placa && !r && <Aviso tipo="erro">Placa não encontrada nesta frota.</Aviso>}
      {r && (
        <div className="space-y-6">
          <Cartao className={r.vinculo ? "border-primaria/50" : ""}>
            <Subtitulo>{r.veiculo.placa} · {r.veiculo.marca} {r.veiculo.modelo}</Subtitulo>
            {r.vinculo ? (
              <div className="text-sm">
                Em {dataHoraBr(iso)} o veículo estava com <span className="text-lg font-bold text-primaria">{r.vinculo.pessoa_nome}</span>{" "}
                <Etiqueta>{TIPO_VINCULO_LABEL[r.vinculo.tipo]}</Etiqueta>
                <div className="text-xs text-texto-suave">Vínculo de {dataHoraBr(r.vinculo.inicio)} até {r.vinculo.fim ? dataHoraBr(r.vinculo.fim) : "agora"}</div>
              </div>
            ) : (
              <p className="text-sm text-texto-suave">Nenhum vínculo registrado nessa data e hora: o veículo estava no pátio, na oficina ou sem responsável.</p>
            )}
          </Cartao>
          <Cartao>
            <div className="mb-2 flex items-center justify-between">
              <Subtitulo>Pasta de documentos</Subtitulo>
              <span className="rounded-lg bg-primaria px-3 py-1 text-xs font-bold text-primaria-texto">⬇ Baixar pasta (simulado)</span>
            </div>
            {r.documentos.map((g) => (
              <div key={g.grupo} className="mb-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">{g.grupo}</div>
                {g.docs.length === 0 ? <p className="text-xs text-texto-suave">Nenhum documento.</p> : (
                  <ul className="text-sm">{g.docs.map((d) => <li key={d.id}>📄 {d.tipo} · {d.nome_arquivo}</li>)}</ul>
                )}
              </div>
            ))}
            {r.vistorias.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Vistorias do vínculo</div>
                <ul className="text-sm">{r.vistorias.map((v) => <li key={v.id}>🔎 {TIPO_VISTORIA_FROTA_LABEL[v.tipo]} · {v.autor} · {dataHoraBr(v.data)} · {v.km.toLocaleString("pt-BR")} km</li>)}</ul>
              </div>
            )}
          </Cartao>
        </div>
      )}
    </>
  );
}
