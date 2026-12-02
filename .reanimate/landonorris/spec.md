Alvo https://landonorris.com/ e as rotas públicas do domínio. Prioridade para a máscara do capacete no carregamento e no movimento do cursor.
Destino index.html e páginas estáticas com CSS e JavaScript. Comparação desktop 1440 × 900.
Fidelidade pixel-faithful, autorizada pelo usuário.

## Implementação verificada

A cena principal está em [data-gl="head"]. O bundle lando-by-OFF+BRAND.05.js usa Three.js r174 para combinar o retrato e o modelo helmet-21.glb. Os materiais, mapas de profundidade e normal, iluminação HDR e a lógica do ponteiro foram preservados. A transição de entrada usa page-transition.riv. REVEAL_DURATION é 1,1 s na configuração da cena. O valor não representa a duração total do carregamento ou do loop.
As imagens e fontes do HTML/CSS, os arquivos Rive, o runtime WASM e os recursos WebGL são servidos pelo projeto. As páginas representam a versão pública capturada. A loja, os vídeos hospedados no Vimeo e os serviços externos mantêm seus destinos.

## Validação da home

Chromium, viewport 1440 × 900, GPU Intel, relógio virtual, seed 4 e RAF a 30 Hz em ambas as versões. Comparação sem deslocamento entre sequências, limiar de diferença média de 2%. A sequência de entrada cobre os primeiros oito segundos. Para o ponteiro, espera de 8,5 segundos e caminho normalizado (0.2, 0.48) → (0.5, 0.45) → (0.8, 0.54).

| Interação | Amostras | Diferença média | Máxima | Erro de início/fim na resolução medida |
| --- | --- | --- | --- | --- |
| Abertura | 81 a 10 fps | 0,44% | 16,38% a 1,3 s, durante a expansão do logotipo | 0 quadros |
| Ponteiro | 33 a 20 fps | 0,06% | 1,46% a 1,3 s | 0 quadros |

As curvas de animação são as do bundle utilizado pela referência. O critério médio passou nos dois ensaios. Os relatórios e as imagens comparativas estão nas pastas compare-entry e compare-pointer.
