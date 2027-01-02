# Formato Alpha — 0.7.0

O único formato jogável é Alpha. O deck principal possui exatamente 35 cartas para iniciar duelo e no máximo três cópias por definição. Criaturas convencionais, magias e armadilhas são permitidas. Facções e raridades são livres; não existe mínimo de criaturas. O Deck de Convergência possui zero a dez híbridos, uma cópia por definição, e permanece independente. As cartas do catálogo estão disponíveis sem coleção limitada.

Rascunhos permitem menos de 35 cartas e são gravados como decks incompletos. Tipos incompatíveis, IDs desconhecidos, excedentes e cópias acima do limite são erros impeditivos. Avisos de ausência de criaturas ou materiais de Convergência não bloqueiam um deck legal.

A configuração ALPHA_FORMAT centraliza tamanhos e limites, e listIssues gera códigos estruturados (incomplete, size, copies, unknown, incompatible). Os validadores do motor reutilizam essa função. Outros formatos podem ser acrescentados futuramente; não existem formatos jogáveis alternativos nesta versão.

A análise de receita verifica criaturas convencionais de cada facção exigida com custo original mínimo da receita. Como as duas facções exigidas são distintas e materiais convencionais têm uma facção, a presença de ambas implica duas instâncias distintas no deck. A análise não garante disponibilidade em campo.
