import type { Metadata } from 'next'
import Link from 'next/link'

import { AvisoDeErro } from '@/components/ui/aviso-de-erro'
import { classesDeBotao, CirculoDoBotao } from '@/components/ui/button'
import { IconeEditar, IconeResultados } from '@/components/ui/icones'
import { LinhaDeAtalho } from '@/components/ui/linha-de-atalho'
import { Topo } from '@/components/ui/topo'
import { BotaoDeSair } from '@/features/auth/components/botao-sair'
import { cepComMascara, perfilDaConta } from '@/features/auth/perfil-da-conta'

export const metadata: Metadata = {
  title: 'Seu perfil',
  robots: { index: false },
}

const DATA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' })

/**
 * O perfil (#71, W3-S10): só os dados da conta, "Editar perfil", o link "Seus resultados" e
 * Sair.
 *
 * Grupos e resultados saíram daqui (D21): os grupos moram na comunidade, os resultados na home
 * e em Seus resultados. O link fica sempre, tenha a pessoa resultado ou não (D27) — quem ainda
 * não fez o quiz encontra o convite na própria tela de destino. E Sair mora só aqui, porque a
 * moldura nova tem só o logo e "Perfil".
 */
export default async function PerfilPage() {
  const perfil = await perfilDaConta()

  return (
    <div className="px-5 pt-2 pb-14">
      <Topo noPerfil />

      {perfil ? (
        <>
          <header className="flex flex-col gap-1.5 pt-3.5">
            <p className="text-text-2 text-xs font-semibold tracking-[0.08em] uppercase">Perfil</p>
            <h1 className="text-[32px] leading-[1.05] font-semibold tracking-[-0.035em] break-words">
              {perfil.displayName}
            </h1>
            <p className="text-text-2 text-[15px]">
              Por aqui desde {DATA.format(new Date(perfil.criadoEm))}.
            </p>
          </header>

          <section aria-labelledby="dados-titulo" className="mt-6 flex flex-col gap-2.5">
            <h2
              id="dados-titulo"
              className="text-text-2 text-[13px] font-semibold tracking-[0.06em] uppercase"
            >
              Seus dados
            </h2>

            <dl className="bg-surface-raised rounded-card flex flex-col gap-1.5 p-1.5">
              <div className="bg-surface-card rounded-tile flex flex-col gap-0.5 px-4 py-3.5">
                <dt className="text-text-2 text-xs font-semibold tracking-[0.04em]">E-mail</dt>
                <dd className="text-base break-all">{perfil.email ?? '—'}</dd>
              </div>

              <div className="bg-surface-card rounded-tile flex flex-col gap-0.5 px-4 py-3.5">
                <dt className="text-text-2 text-xs font-semibold tracking-[0.04em]">CEP</dt>
                {perfil.postalCode ? (
                  <dd className="flex flex-col gap-0.5">
                    <span className="text-base">{cepComMascara(perfil.postalCode)}</span>
                    {/* Bairro e cidade saem do CEP na leitura. Um CEP que deixou de existir
                        nos arquivos aparece sozinho, em vez de uma linha pela metade. */}
                    {perfil.bairro && perfil.cidade ? (
                      <span className="text-text-soft text-sm">
                        {perfil.bairro} · {perfil.cidade}
                      </span>
                    ) : null}
                  </dd>
                ) : (
                  <dd className="text-text-soft text-base">Nenhum CEP informado.</dd>
                )}
              </div>
            </dl>

            {/* A única ação com destaque na tela: no perfil nada compete com a home, e o que
                se vem fazer aqui é conferir e corrigir. */}
            <Link href="/perfil/editar" className={classesDeBotao('principal', 'mt-1')}>
              Editar perfil
              <CirculoDoBotao>
                <IconeEditar tamanho={19} />
              </CirculoDoBotao>
            </Link>
          </section>

          <LinhaDeAtalho
            href="/resultados"
            icone={<IconeResultados tamanho={20} />}
            titulo="Seus resultados"
            className="mt-7"
          />

          <BotaoDeSair className="mt-7 flex justify-center" />
        </>
      ) : (
        // Diferente de um perfil vazio de propósito: antes, a falha de leitura mandava para a
        // página inicial sem aviso, e a pessoa não sabia se a conta ainda existia.
        <AvisoDeErro mensagem="Não foi possível carregar seu perfil agora." className="mt-5">
          {/* `<a>` e não `<Link>`: tentar de novo é pedir a página ao servidor outra vez, e a
              recarga inteira é o jeito que não depende de cache nenhum do roteador. */}
          <a href="/perfil" className={classesDeBotao('escura')}>
            Tentar de novo
          </a>
        </AvisoDeErro>
      )}
    </div>
  )
}
