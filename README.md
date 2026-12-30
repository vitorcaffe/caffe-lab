# CAFFE LAB

Laboratório de upgrade de PC, criado por **VITOR CAFFE**. A pessoa informa as peças e o que quer jogar ou fazer, e o PC aparece em 3D com o que vale trocar.

Endereço, depois de publicado: https://vitorcaffe.github.io/caffe-lab/

## Colocar no ar

1. Em **Settings**, no fim da página **General**, clique em **Change visibility** e escolha **Public**. No plano grátis do GitHub, só repositório público vira site.
2. Em **Settings > Pages**, em **Branch**, escolha **main** e **/ (root)** e clique em **Save**.
3. Espere uns 2 minutos e abra o endereço acima.

## O que é ao vivo e o que não é

| Informação | De onde vem |
|---|---|
| Texto e foto de cada peça | Wikipédia, buscada na hora pelo navegador do visitante |
| Preço de agora, testes e lojas | Google, aberto em outra aba com a busca pronta |
| Preços de referência | Guardados em `src/data.js`, coletados até 29/12/2026 |
| Força das peças | Tabelas do Tom's Hardware (out/2026). Peças antigas foram convertidas ou estimadas |
| FPS | Estimativa do site, em qualidade alta, sem DLSS ou FSR |

O Google encerra em 1º de janeiro de 2027 a API que permitiria mostrar resultados dele dentro do site.

## Mudar alguma coisa

- Nome do site e da marca: `src/config.js` e os textos no topo de `index.html`.
- Peças, preços, jogos e trabalhos: `src/data.js`.
- Código de associado da Amazon: `AMAZON_TAG` em `src/config.js`. Deixe vazio para tirar os botões da Amazon.
- Depois de mudar algo em `src/`, rode `npm install` e `npm run build`.

Personagens originais: Pino (capacitor), Ohm (símbolo da resistência) e Fita (cabo flat).
Usa Three.js (licença MIT) e a fonte Archivo (licença OFL, em `assets/archivo-LICENSE.txt`).
