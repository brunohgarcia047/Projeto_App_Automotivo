import { emitirLaudoAction } from "@/actions/prestador";
import { listarLaudosDoPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, dataHoraBr } from "@/lib/orcamento";
import { TIPO_LAUDO_LABEL } from "@/lib/tipos";
import { Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

const CHECKLIST: [string, string][] = [
  ["estrutura_ok", "Estrutura sem indícios de colisão"],
  ["pintura_ok", "Pintura original / sem repintura estrutural"],
  ["chassi_ok", "Chassi e numeração conferem"],
  ["motor_ok", "Motor e câmbio sem adulteração"],
  ["documentos_ok", "Documentação sem restrição"],
  ["fotos_ok", "Fotos obrigatórias anexadas"],
];

export default async function LaudosPage() {
  const s = await exigirSessao("prestador");
  const laudos = listarLaudosDoPrestador(s.id);
  const pendentes = laudos.filter((l) => l.resultado === "pendente");
  const emitidos = laudos.filter((l) => l.resultado !== "pendente");

  return (
    <>
      <Titulo sub="App do vistoriador: agenda de pedidos, checklist guiado com fotos obrigatórias e laudo na hora enviado às partes. Cautelar aprovada dá o selo Certificado ao veículo.">
        Laudos de vistoria
      </Titulo>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <Subtitulo>Agenda ({pendentes.length})</Subtitulo>
          {pendentes.length === 0 ? (
            <Vazio>Nenhuma vistoria pendente.</Vazio>
          ) : (
            <div className="space-y-4">
              {pendentes.map((l) => (
                <Cartao key={l.id}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold">{TIPO_LAUDO_LABEL[l.tipo]} · {l.veiculo.marca} {l.veiculo.modelo} {l.veiculo.ano}</div>
                      <div className="text-xs text-texto-suave">{l.veiculo.placa} · solicitado por {l.solicitante.nome} · agendado {dataBr(l.data_agendada)}</div>
                    </div>
                    <Etiqueta cor="amber">pendente</Etiqueta>
                  </div>
                  <form action={emitirLaudoAction} className="mt-3 space-y-2">
                    <input type="hidden" name="laudo_id" value={l.id} />
                    {CHECKLIST.map(([k, r]) => (
                      <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked className="h-4 w-4" /> {r}</label>
                    ))}
                    <Campo rotulo="Observações"><textarea name="observacoes" rows={2} className={classeInput} /></Campo>
                    <div className="flex gap-2">
                      <Botao name="resultado" value="aprovado" variante="sucesso" className="flex-1">Aprovar e emitir laudo</Botao>
                      <Botao name="resultado" value="reprovado" variante="perigo" className="flex-1">Reprovar</Botao>
                    </div>
                  </form>
                </Cartao>
              ))}
            </div>
          )}
        </div>
        <div>
          <Subtitulo>Emitidos ({emitidos.length})</Subtitulo>
          {emitidos.length === 0 ? (
            <Vazio>Nenhum laudo emitido.</Vazio>
          ) : (
            <ul className="space-y-2 text-sm">
              {emitidos.map((l) => (
                <li key={l.id} className="rounded-lg border border-borda bg-superficie p-3">
                  <div className="flex justify-between">
                    <span className="font-medium">{TIPO_LAUDO_LABEL[l.tipo]} · {l.veiculo.marca} {l.veiculo.modelo}</span>
                    <Etiqueta cor={l.resultado === "aprovado" ? "green" : "red"}>{l.resultado}</Etiqueta>
                  </div>
                  <div className="text-xs text-texto-suave">{l.veiculo.placa} · {dataHoraBr(l.data)} · {l.solicitante.nome}</div>
                  {l.observacoes && <div className="text-xs">{l.observacoes}</div>}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-texto-suave">Financeiro com a comissão do app por laudo aparece na aba Financeiro.</p>
        </div>
      </div>
    </>
  );
}
