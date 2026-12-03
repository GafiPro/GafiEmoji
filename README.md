# GafiEmoji

**Emojis à distância de dois pontos.** O GafiEmoji é uma extensão para Chrome e Edge que sugere emojis enquanto escreves códigos como `:sob:` e os converte diretamente no campo de texto.

## Funcionalidades

- Sugestões instantâneas ao escrever `:` e começar um shortcode.
- Conversão automática de códigos reconhecidos, por exemplo `:sob:` → 😭.
- Catálogo com 1.919 emojis Unicode, incluindo sequências e modificadores de tom de pele.
- Mais de 15.000 palavras-chave e aliases em inglês, com sinónimos portugueses para emojis comuns.
- Pesquisa sem acentos e com nomes compostos: `:coracao:`, `:red heart:` ou `:heart_eyes:`.
- Navegação pelas sugestões com as setas, Enter ou clique.
- Funciona em campos de texto, áreas de texto e na maioria dos editores `contenteditable`.
- Atalhos e preferências configuráveis no popup.
- Processamento local: o texto escrito nunca é enviado para um servidor.

## Instalação (modo de programador)

1. Descarrega este repositório ou escolhe **Code → Download ZIP** no GitHub.
2. Extrai o ZIP para uma pasta.
3. Abre `chrome://extensions` no Chrome ou `edge://extensions` no Edge.
4. Ativa **Modo de programador**.
5. Escolhe **Carregar sem compactação** e seleciona a pasta do GafiEmoji.
6. Abre uma página normal e experimenta escrever `:sob:` ou `:heart:`.

## Utilização

- Escreve `:` num campo de texto para abrir as sugestões.
- Continua a escrever para filtrar, por exemplo `:smi`.
- Usa **↑ / ↓** para percorrer os resultados e **Enter** para inserir.
- Também podes clicar numa sugestão.
- Com a conversão automática ativa, um shortcode reconhecido é convertido assim que fechas o código, por exemplo ao escreveres o último `:` de `:sob:`.

O popup da extensão permite ativar/desativar as sugestões e a conversão automática.

## Compatibilidade e limites

O GafiEmoji é injectado em páginas HTTP e HTTPS e funciona nos campos de texto HTML mais comuns, incluindo muitos editores ricos. A compatibilidade depende de cada site: editores com estruturas muito personalizadas, Shadow DOM fechado ou teclados próprios podem limitar a deteção ou a inserção.

Como qualquer extensão de navegador, não funciona em páginas internas protegidas do browser (por exemplo `chrome://`), na Chrome Web Store, nem em aplicações nativas fora do navegador. A extensão não consegue escrever em todas as aplicações do computador.

## Catálogo de emojis e atribuição

O catálogo combina palavras-chave do [emojilib](https://github.com/muan/emojilib) e nomes/shortcodes do [iamcal/emoji-data](https://github.com/iamcal/emoji-data). Ambos são distribuídos sob licença MIT; os avisos e textos integrais das licenças estão em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). O GafiEmoji acrescenta sinónimos em português e mantém o processamento local.

## Privacidade

Não existem pedidos de rede, analytics ou recolha de conteúdo. A lista de emojis está incluída na extensão e as preferências ficam guardadas localmente através de `chrome.storage.local`.

## Desenvolvimento

Não é necessário Node.js, npm ou um processo de compilação. O projeto usa Manifest V3 e JavaScript simples.

## Licença

MIT. Consulta [LICENSE](LICENSE).
