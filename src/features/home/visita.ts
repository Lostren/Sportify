/**
 * O cookie com o id do último resultado que a home mostrou neste navegador.
 *
 * É o que separa a primeira visita depois de um resultado da volta dias depois (a linha de
 * contexto da saudação, critério 11 da #71): o banco guarda os resultados, mas não quem já
 * os viu. Vive num módulo sem `'use client'` porque as duas pontas o leem — a página, no
 * servidor, e `<MarcarVisita>`, no navegador.
 *
 * Guarda um id, e não "já visitei": quando chega um resultado novo, o id muda, e a home volta a
 * tratar a chegada como nova. É por navegador, e não por conta; errar aqui custa só a frase.
 */
export const COOKIE_DA_VISITA = 'sportify-home-visto'
