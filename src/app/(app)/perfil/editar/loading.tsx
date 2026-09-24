import { EsqueletoDaEdicaoDoPerfil } from '@/features/auth/components/perfil-esqueleto'

/**
 * Próprio da edição: sem ele, o `loading.tsx` de `/perfil` valeria também aqui, e quem abre a
 * edição veria, por um instante, o esqueleto de outra tela.
 */
export default function CarregandoAEdicaoDoPerfil() {
  return <EsqueletoDaEdicaoDoPerfil />
}
