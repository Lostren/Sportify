/**
 * A origem por onde o usuário realmente chegou.
 *
 * Existe porque `request.nextUrl` e `new URL(request.url)` respondem com o host
 * *interno* do servidor, não com o que o cliente pediu: em `next dev` isso é sempre
 * `localhost`, mesmo para quem digitou `127.0.0.1`. Redirecionar para o host errado
 * descarta a sessão inteira — cookie é por host, e `localhost` e `127.0.0.1` são hosts
 * diferentes para o navegador, apesar de serem a mesma máquina.
 *
 * Era exatamente isso que quebrava o link de recuperação: o callback trocava a sessão
 * pelo código, gravava o cookie em `127.0.0.1` e mandava o usuário para `localhost`,
 * onde ele chegava deslogado.
 */
export function origemDaRequisicao(cabecalhos: Headers): string {
  // Atrás de proxy o cabeçalho pode trazer uma lista; o primeiro é o host da borda.
  const encaminhado = cabecalhos.get('x-forwarded-host')?.split(',')[0]?.trim()
  const host = encaminhado || cabecalhos.get('host') || '127.0.0.1:3000'
  const protocolo = cabecalhos.get('x-forwarded-proto')?.split(',')[0]?.trim() || protocoloDe(host)

  return `${protocolo}://${host}`
}

/**
 * Sem `x-forwarded-proto` a suposição segura é `https`, e não `http`: errar para
 * `https` num ambiente sem TLS quebra visivelmente, enquanto errar para `http` em
 * produção manda o link do e-mail — com o código de sessão — por texto claro.
 */
function protocoloDe(host: string): string {
  const local = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)

  return local ? 'http' : 'https'
}
