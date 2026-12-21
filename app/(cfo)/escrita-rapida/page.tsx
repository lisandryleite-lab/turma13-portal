import Link from "next/link"

const passo: React.CSSProperties = { padding: "12px 14px", borderRadius: 10, background: "var(--surface)", marginBottom: 10, lineHeight: 1.5 }
const titulo: React.CSSProperties = { fontFamily: "var(--serif-cfo)", fontSize: "1.15rem", color: "var(--ink)", marginTop: 24, marginBottom: 8 }
const texto: React.CSSProperties = { color: "var(--ink-60)", lineHeight: 1.5, marginBottom: 10 }

export default function EscritaRapidaPage() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "32px 24px" }}>
      <Link href="/inicio" style={{ color: "var(--olive)", fontSize: 14, fontWeight: 600, textDecoration: "none" }}>← Início</Link>
      <h1 style={{ fontFamily: "var(--serif-cfo)", fontWeight: 600, fontSize: "1.75rem", color: "var(--olive)", marginTop: 16, marginBottom: 8 }}>
        Escrita rápida do Claude
      </h1>
      <p style={texto}>
        No computador, segure uma tecla, fale, e o texto é digitado onde o cursor estiver. Também dá para pedir que o Claude escreva, edite ou responda ali mesmo.
      </p>
      <p style={texto}>
        Precisa do aplicativo <strong>Claude Desktop</strong> atualizado (versão 19.28495.0 ou mais nova), em um plano Free, Pro, Max ou Ultra. Funciona no Windows, no Mac (macOS 14 ou mais novo) e no Linux (X11). Ainda está em teste (beta) e não é para celular.
      </p>

      <h2 style={titulo}>Como ligar</h2>
      <div style={passo}><strong>1.</strong> Abra o Claude Desktop e vá em <strong>Settings &gt; Desktop app</strong> (em algumas versões, <strong>Settings &gt; System</strong>).</div>
      <div style={passo}><strong>2.</strong> Em <strong>Quick write</strong>, ligue <strong>Dictate anywhere</strong>.</div>
      <div style={passo}><strong>3.</strong> Leia o aviso sobre o que é enviado e clique em <strong>Got it</strong>.</div>
      <div style={passo}><strong>4.</strong> No Mac, permita o acesso a <strong>Acessibilidade</strong> e <strong>Microfone</strong>.</div>

      <h2 style={titulo}>Como usar</h2>
      <p style={texto}>Clique onde o texto deve aparecer, segure a tecla e solte quando terminar.</p>
      <div style={passo}>
        <strong>Ditar:</strong> segure o <strong>Ctrl direito</strong> (Mac: Command direito) e fale.
      </div>
      <div style={passo}>
        <strong>Pedir falando:</strong> segure <strong>Ctrl direito + Shift direito</strong> (Mac: Command direito + Option direito) e diga, por exemplo, “responda que quinta está ótimo”.
      </div>
      <div style={passo}>
        <strong>Pedir digitando:</strong> segure o <strong>Alt direito</strong> (Mac: Option direito) e digite o pedido. No teclado ABNT2 essa tecla costuma ser o AltGr; se atrapalhar, troque nas configurações.
      </div>
      <div style={passo}>
        <strong>Cancelar:</strong> tecla <strong>Esc</strong>. O ditado para sozinho depois de 2 minutos.
      </div>
      <p style={texto}>
        Selecione um texto antes para o Claude mudá-lo ou responder sobre ele. A troca sai em texto simples: negrito e links se perdem.
      </p>

      <h2 style={titulo}>Atenção</h2>
      <div style={{ padding: "12px 14px", borderRadius: 10, background: "#fbf3e3", border: "1px solid var(--gold)", fontSize: 14, lineHeight: 1.6 }}>
        <p style={{ margin: "0 0 8px" }}>O áudio é enviado depois de 0,7 segundo com a tecla apertada, <strong>inclusive vozes de quem estiver por perto</strong>. Evite ditar informação sigilosa ou dados de terceiros.</p>
        <p style={{ margin: "0 0 8px" }}>Os pedidos gastam o limite do seu plano. Confira o resultado antes de enviar: o Claude pode errar.</p>
        <p style={{ margin: 0 }}>Não digita em terminal, gerenciador de senhas nem campo de senha.</p>
      </div>

      <h2 style={titulo}>Não funcionou?</h2>
      <p style={texto}>
        Segure a tecla um pouco mais, sem apertar outras. Confira se <strong>Dictate anywhere</strong> está ligado, se o microfone está liberado e se há internet. Se o <strong>Quick write</strong> não aparecer, atualize o aplicativo.
      </p>
    </main>
  )
}
