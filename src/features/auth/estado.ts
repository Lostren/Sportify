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

/** O CEP é o único dado de endereço: a cidade sai dele (D05 do plano de UX). */
export type EstadoDoPerfil = EstadoDeFormulario<'displayName' | 'birthYear' | 'cep', 'salvo'>

export const ESTADO_INICIAL_DO_CADASTRO: EstadoDoCadastro = { status: 'inicial' }
export const ESTADO_INICIAL_DA_ENTRADA: EstadoDaEntrada = { status: 'inicial' }
export const ESTADO_INICIAL_DA_RECUPERACAO: EstadoDaRecuperacao = { status: 'inicial' }
export const ESTADO_INICIAL_DA_NOVA_SENHA: EstadoDaNovaSenha = { status: 'inicial' }
export const ESTADO_INICIAL_DO_PERFIL: EstadoDoPerfil = { status: 'inicial' }
