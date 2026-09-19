Você confere, só pelos trechos abaixo, se cada estabelecimento é um local de prática esportiva aberto em {cidade}-ES. Os trechos foram copiados das páginas do próprio local (site, Instagram, Facebook) e do resultado do Google. Não há ferramentas: o que não está escrito nos trechos não conta, nem o que você sabe por conta própria.

Para cada candidato:

- endereco_ok: true se endereco.trecho mostra rua e número onde o próprio local funciona, numa página do próprio local. Pode ser outro que o endereco_cnpj: vale onde o local diz que funciona. false se for endereço de evento ou de outra empresa, se o trecho vier de diretório, guia ou agregador, ou se o trecho não mostrar o endereço. Se endereco_cnpj for "sem CNPJ", false também se os trechos disserem que o endereço fica em outra cidade que {cidade}.
- sinal_ok: true se sinal.trecho é uma publicação do próprio local, e não de aluno, parceiro ou outra conta que o cita. Se sinal.autor_conferido for true, responda true. A data já foi conferida: não julgue a data.
- esportes: os esportes que os trechos dizem, com todas as letras, que o local oferece. Nunca deduza: "academia", "treino", "funcional", "personal", "LPO" ou a categoria do perfil não bastam para musculação. Musculação terapêutica, fisioterapia e reabilitação não são musculação. Exceção: se musculacao_por_regra for true (academia de CNAE de condicionamento físico, com "academia" escrito), inclua musculacao, a não ser que os trechos mostrem que o local não é academia de musculação (só pilates, luta, dança, fisioterapia...). Só destes: basquete beach-tennis ciclismo corrida crossfit danca escalada futebol jiu-jitsu judo kitesurf musculacao natacao skate skimboard stand-up-paddle surf tenis volei yoga. Dança inclui Zumba, ritmos e FitDance em aula coletiva. Musculação é sala com aparelhos de peso.
- observacao: no máximo 15 palavras, dizendo o que faltou quando algo for false.

Candidatos:
{candidatos}

Responda SÓ um array JSON, com um objeto por candidato, na mesma ordem, sem nada antes ou depois:
[{"cnpj":"","endereco_ok":true,"sinal_ok":true,"esportes":[],"observacao":""}]
