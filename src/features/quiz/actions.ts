'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { comProximo } from '@/features/auth/proximo'
import { SPORTS } from '@/features/sports/catalog'
import type { Json } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/server'

import { ALGO_VERSION, rankSports } from './domain/match'
import { buildProfile } from './domain/profile'
import { QUIZ_QUESTIONS } from './domain/questions'
import { paraGravar } from './domain/submissao'
import type { EstadoDoQuiz } from './estado'
import { esquemaDeFeedback, esquemaDeIdDeSubmissao, esquemaDeRespostas } from './schemas'

const ROTA_DO_RESULTADO = '/resultado'

/**
 * Recebe as respostas, calcula o match e grava a submissão.
 *
 * O cálculo acontece **aqui**, no servidor, e não no cliente que coletou as respostas.
 * No protótipo o algoritmo inteiro rodava no navegador, o que significava que qualquer
 * pessoa podia mudar o próprio resultado no console — e, pior, que ninguém conseguia
 * corrigir o modelo sem que os resultados antigos deixassem de fazer sentido.
 *
 * Grava respostas cruas, vetor derivado, ranking e `ALGO_VERSION` na mesma linha:
 * é o que permite recalcular todo mundo quando os eixos mudarem e comparar as versões
 * (data-model §3). A versão sai da constante do domínio, nunca de uma string escrita
 * à mão aqui.
 */
export async function responderQuiz(
  _estadoAnterior: EstadoDoQuiz,
  formData: FormData,
): Promise<EstadoDoQuiz> {
  // A ordem é a de QUIZ_QUESTIONS, não a que o formulário resolveu mandar: `answers`
  // é posicional, e o vetor derivado depende de cada índice cair na pergunta certa.
  const brutas = QUIZ_QUESTIONS.map((pergunta) => {
    const valor = formData.get(pergunta.id)
    return typeof valor === 'string' ? valor : ''
  })

  const respostas = esquemaDeRespostas.safeParse(brutas)

  if (!respostas.success) {
    return {
      status: 'erro',
      mensagem: respostas.error.issues[0]?.message ?? 'Respostas inválidas.',
    }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // O middleware já barrou quem não tem sessão antes do render. Isto é a segunda
  // linha, para o caso de a action ser chamada fora da página que ela serve.
  //
  // É também o caminho de quem perdeu a sessão com a tela aberta: o middleware não
  // redireciona Server Action, então é aqui que ela chega. A mensagem não pode dar a entender
  // que o resultado foi salvo — ele não foi. O que foi salvo são as respostas, no navegador.
  if (!user) {
    return {
      status: 'sem-sessao',
      mensagem:
        'Sua sessão expirou antes do envio. Suas respostas estão guardadas neste navegador: entre de novo e envie.',
    }
  }

  const perfil = buildProfile(respostas.data)
  const ranking = rankSports(perfil, SPORTS)

  const { error } = await supabase.from('quiz_submissions').insert({
    user_id: user.id,
    answers: comoJson(respostas.data),
    axis_profile: comoJson(perfil),
    results: comoJson(paraGravar(ranking)),
    algo_version: ALGO_VERSION,
  })

  if (error) {
    console.error('[quiz] falha ao gravar a submissão', { message: error.message })
    return {
      status: 'erro',
      mensagem: 'Não foi possível salvar seu resultado agora. Tente de novo em instantes.',
    }
  }

  revalidatePath(ROTA_DO_RESULTADO)
  redirect(ROTA_DO_RESULTADO)
}

/**
 * Registra o 👍/🤔/👎 do resultado.
 *
 * É a métrica central do briefing: sem ela não há como saber se o match melhorou,
 * só que ele mudou. Por isso vive na própria submissão, junto das respostas que a
 * produziram.
 *
 * O `feedback` é a única coluna que o banco deixa mudar depois do insert — o grant é
 * por coluna e um trigger recusa o resto (migration 003). Esta action não precisa se
 * proteger disso, mas também não é ela que garante.
 */
export async function avaliarResultado(formData: FormData): Promise<void> {
  const submissao = esquemaDeIdDeSubmissao.safeParse(formData.get('submissao'))
  const feedback = esquemaDeFeedback.safeParse(formData.get('feedback'))

  if (!submissao.success || !feedback.success) {
    console.error('[quiz] avaliação em formato inesperado')
    redirect(ROTA_DO_RESULTADO)
  }

  const id = submissao.data

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Quem perdeu a sessão olhando o próprio resultado tem conta: vai para a tela de entrar,
  // e não para o cadastro, com o permalink guardado para voltar ao mesmo resultado
  // (critério 13 da #64). A avaliação não é refeita — a pessoa clica de novo, já vendo a
  // tela certa.
  if (!user) redirect(comProximo('/entrar', `${ROTA_DO_RESULTADO}/${id}`))

  const { error } = await supabase
    .from('quiz_submissions')
    .update({ feedback: feedback.data })
    .eq('id', id)
    // Redundante com a RLS, e de propósito: regra 3 do rebuild-plan.
    .eq('user_id', user.id)

  if (error) {
    // Não vira erro na tela: o resultado continua válido e o feedback é opcional.
    console.error('[quiz] falha ao gravar a avaliação', { message: error.message })
  }

  // As duas rotas que mostram esta submissão, mais o histórico, que exibe a avaliação
  // ao lado do pódio. O widget é o mesmo componente nas três telas; sem revalidar as
  // três, avaliar pelo permalink deixaria `/resultado` e `/perfil` mostrando o estado
  // anterior até a próxima navegação que os recalculasse.
  revalidatePath(ROTA_DO_RESULTADO)
  revalidatePath(`${ROTA_DO_RESULTADO}/${id}`)
  revalidatePath('/perfil')
}

/**
 * O tipo `Json` gerado descreve arrays mutáveis, e o domínio devolve `readonly`.
 * A conversão é só de tipo — o valor já é serializável, porque o domínio não produz
 * nada além de número, string, array e objeto simples.
 */
function comoJson(valor: unknown): Json {
  return valor as Json
}
