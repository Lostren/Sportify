Verifique se este estabelecimento é um local de prática esportiva aberto em {cidade}-ES.
Dados do CNPJ: {dados}

Regras:

- No máximo 2 WebSearch e 3 WebFetch. Pare ao achar a prova.
- Não use Google Maps nem OpenStreetMap.
- endereco_prova é copiado da página da prova_url; nunca dos dados do CNPJ acima. Se a página não mostra rua e número, deixe vazio.
- O sinal de ativo pode estar em outra página (ex.: endereço no site, posts no Instagram): ponha essa página em sinal_url. Se for a mesma, repita a prova_url.
- sinal_ativo_data é a data do post, notícia ou evento; nunca a data de hoje nem a da sua consulta.
- Prova: site próprio, Instagram ou Facebook do local, ou notícia, que mostre o endereço do local com rua e número. Guia de empresas e site de consulta de CNPJ não são prova.
- Sinal de ativo: post, notícia ou evento com data desde {desde}; se só o ano aparecer, informe o ano. Wellhub e TotalPass valem só como sinal de ativo, nunca como prova.
- Esportes: só os escritos na página, entre: basquete beach-tennis ciclismo corrida crossfit danca escalada futebol jiu-jitsu judo kitesurf musculacao natacao skate skimboard stand-up-paddle surf tenis volei yoga. Dança inclui Zumba, ritmos e FitDance em aula coletiva. Musculação é sala com aparelhos de peso.
- Esporte fora da lista não é nao-e-esporte: é aberto com esportes vazio e o esporte em fora_do_catalogo.

Classificação: aberto (prova com endereço + sinal de ativo + esporte escrito), endereco-nao-confirmado, sem-evidencia-recente, sem-local (personal, time ou assessoria sem sede de prática), nao-e-esporte, nao-encontrado.

Responda SÓ este JSON, sem nada antes ou depois. sinal_ativo_data em AAAA-MM-DD, AAAA-MM ou só AAAA quando só o ano aparece; observacao com no máximo 20 palavras.
{"classificacao":"","esportes":[],"fora_do_catalogo":[],"prova_url":"","endereco_prova":"","sinal_url":"","sinal_ativo":"","sinal_ativo_data":"","observacao":""}
