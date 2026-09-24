/**
 * Estado devolvido pelas Server Actions de auth para as telas.
 *
 * Fica em módulo próprio porque um arquivo `'use server'` só pode exportar funções
 * assíncronas — as constantes de estado inicial não caberiam lá. A forma genérica saiu
 * daqui para `@/lib/formulario` quando a comunidade passou a usá-la também.
 */
import type { EstadoDeFormulario } from '@/lib/formulario'

export type EstadoDoCadastro = EstadoDeFormulario<
  'displayName' | 'email' | 'password',
  'confirmar-email'
>

export type EstadoDaEntrada = EstadoDeFormulario<'email' | 'password', never>

export type EstadoDaRecuperacao = EstadoDeFormulario<'email', 'enviado'>

export type EstadoDaNovaSenha = EstadoDeFormulario<'password' | 'confirmacao', never>

/**
 * O CEP é o único dado de endereço: a cidade sai dele (D05 do plano de UX). O ano de
 * nascimento saiu da edição (#71): nada no produto o usa.
 *
 * `sessao-expirada` é um status próprio, e não um `erro` com outra frase, porque a tela
 * responde a ele de outro jeito: oferece "Entrar" levando o que a pessoa digitou (D31).
 */
export type EstadoDoPerfil = EstadoDeFormulario<'displayName' | 'cep', 'salvo' | 'sessao-expirada'>

export const ESTADO_INICIAL_DO_CADASTRO: EstadoDoCadastro = { status: 'inicial' }
export const ESTADO_INICIAL_DA_ENTRADA: EstadoDaEntrada = { status: 'inicial' }
export const ESTADO_INICIAL_DA_RECUPERACAO: EstadoDaRecuperacao = { status: 'inicial' }
export const ESTADO_INICIAL_DA_NOVA_SENHA: EstadoDaNovaSenha = { status: 'inicial' }
export const ESTADO_INICIAL_DO_PERFIL: EstadoDoPerfil = { status: 'inicial' }
