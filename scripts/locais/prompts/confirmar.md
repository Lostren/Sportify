Outra checagem concluiu que este estabelecimento é um local de prática esportiva aberto em {cidade}-ES. Confirme ou corrija, abrindo a prova.
Dados do CNPJ: {dados}
Conclusão anterior: {anterior}

Regras:

- Abra a prova_url com WebFetch. No máximo 1 WebSearch e 3 WebFetch no total.
- Não use Google Maps nem OpenStreetMap.
- endereco_prova é copiado da página da prova_url; nunca dos dados do CNPJ acima. Se a página não mostra rua e número, deixe vazio.
- O sinal de ativo pode estar em outra página (ex.: endereço no site, posts no Instagram): ponha essa página em sinal_url. Se for a mesma, repita a prova_url.
- sinal_ativo_data é a data do post, notícia ou evento; nunca a data de hoje nem a da sua consulta.
- Confira na página: o endereço do local com rua e número, e cada esporte, que só fica se a página disser a modalidade.
- Não reconfira a data quando sinal_url for um post do Instagram (/p/ ou /reel/): ela foi tirada do código do post e já está certa. Nos outros casos, confira a data do post, notícia ou evento (desde {desde}).
- Esportes possíveis: basquete beach-tennis ciclismo corrida crossfit danca escalada futebol jiu-jitsu judo kitesurf musculacao natacao skate skimboard stand-up-paddle surf tenis volei yoga. Dança inclui Zumba, ritmos e FitDance em aula coletiva. Musculação é sala com aparelhos de peso.
- Se a página não abrir ou pedir login, responda classificacao pendente-manual.
- Se algo não se confirmar, rebaixe: endereco-nao-confirmado, sem-evidencia-recente, sem-local, nao-e-esporte ou nao-encontrado.

Responda SÓ este JSON, sem nada antes ou depois. sinal_ativo_data em AAAA-MM-DD, AAAA-MM ou só AAAA quando só o ano aparece; observacao com no máximo 20 palavras.
{"classificacao":"","esportes":[],"fora_do_catalogo":[],"prova_url":"","endereco_prova":"","sinal_url":"","sinal_ativo":"","sinal_ativo_data":"","observacao":""}
